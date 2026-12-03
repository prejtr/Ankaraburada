-- =============================================================================
-- Ankara Burada · 0003 · İşlem geçmişi (audit) ve moderasyon logları
-- =============================================================================

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  table_name text not null,
  record_id text,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_table_record_idx on public.audit_logs (table_name, record_id);
create index audit_logs_actor_idx on public.audit_logs (actor_id, created_at desc);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

comment on table public.audit_logs is 'Tüm yönetimsel yazma işlemleri. Yalnızca trigger yazar, yalnızca admin okur.';

create table public.moderation_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index moderation_logs_target_idx on public.moderation_logs (target_type, target_id);
create index moderation_logs_actor_idx on public.moderation_logs (actor_id, created_at desc);

-- Genel audit trigger'ı. Tabloya eklemek için:
--   create trigger <t>_audit after insert or update or delete on public.<t>
--     for each row execute function private.audit_row();
create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
  v_id text := coalesce(v_new ->> 'id', v_old ->> 'id',
                        v_new ->> 'user_id', v_old ->> 'user_id');
begin
  if tg_op = 'UPDATE' and v_old = v_new then
    return null;
  end if;
  insert into public.audit_logs (actor_id, table_name, record_id, action, old_data, new_data)
  values (auth.uid(), tg_table_name, v_id, tg_op, v_old, v_new);
  return null;
end;
$$;

create or replace function private.log_moderation(
  p_action text, p_target_type text, p_target_id text, p_reason text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.moderation_logs (actor_id, action, target_type, target_id, reason, metadata)
  values (auth.uid(), p_action, p_target_type, p_target_id, p_reason, coalesce(p_metadata, '{}'::jsonb));
$$;

revoke all on function private.audit_row() from public, anon, authenticated;
revoke all on function private.log_moderation(text, text, text, text, jsonb) from public, anon, authenticated;

alter table public.audit_logs enable row level security;
alter table public.moderation_logs enable row level security;

create policy audit_logs_admin_read on public.audit_logs for select
  using ((select private.is_admin()));
create policy moderation_logs_read on public.moderation_logs for select
  using ((select private.is_admin()) or actor_id = (select auth.uid()));

revoke insert, update, delete on public.audit_logs, public.moderation_logs from anon, authenticated;

-- Rol ve izin tablolarını audit'e bağla
create trigger user_roles_audit after insert or update or delete on public.user_roles
  for each row execute function private.audit_row();
create trigger user_permission_overrides_audit after insert or update or delete on public.user_permission_overrides
  for each row execute function private.audit_row();
create trigger user_bans_audit after insert or update or delete on public.user_bans
  for each row execute function private.audit_row();
create trigger role_permissions_audit after insert or update or delete on public.role_permissions
  for each row execute function private.audit_row();

-- -----------------------------------------------------------------------------
-- Rol / izin / yasak yönetimi RPC'leri (tabloya doğrudan yazma kapalı)
-- -----------------------------------------------------------------------------
create or replace function public.admin_set_role(p_user uuid, p_role text, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'ERR_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  if p_role = 'user' then
    raise exception 'ERR_INVALID_ROLE: user rolü kaldırılamaz' using errcode = '22023';
  end if;
  if p_user = auth.uid() and p_role = 'admin' and not p_enabled then
    raise exception 'ERR_SELF_DEMOTION: kendi admin yetkinizi kaldıramazsınız' using errcode = '22023';
  end if;

  if p_enabled then
    insert into public.user_roles (user_id, role_key, granted_by)
    values (p_user, p_role, auth.uid())
    on conflict do nothing;
  else
    delete from public.user_roles where user_id = p_user and role_key = p_role;
  end if;
end;
$$;

create or replace function public.admin_set_permission_override(
  p_user uuid, p_permission text, p_granted boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'ERR_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  if p_granted is null then
    delete from public.user_permission_overrides
     where user_id = p_user and permission_key = p_permission;
  else
    insert into public.user_permission_overrides (user_id, permission_key, granted, granted_by)
    values (p_user, p_permission, p_granted, auth.uid())
    on conflict (user_id, permission_key)
    do update set granted = excluded.granted, granted_by = excluded.granted_by, created_at = now();
  end if;
end;
$$;

create or replace function public.moderate_ban_user(p_user uuid, p_reason text, p_until timestamptz default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_permission('users.ban') then
    raise exception 'ERR_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  -- Moderatör yalnızca sıradan kullanıcıları yasaklayabilir.
  if not private.is_admin() and exists (
    select 1 from public.user_roles where user_id = p_user and role_key in ('moderator', 'admin')
  ) then
    raise exception 'ERR_NOT_AUTHORIZED: personel hesapları yalnızca admin tarafından yasaklanabilir'
      using errcode = '42501';
  end if;

  insert into public.user_bans (user_id, reason, banned_by, banned_until)
  values (p_user, p_reason, auth.uid(), p_until)
  on conflict (user_id) do update
    set reason = excluded.reason, banned_by = excluded.banned_by,
        banned_until = excluded.banned_until, created_at = now();

  perform private.log_moderation('user.ban', 'profile', p_user::text, p_reason,
    jsonb_build_object('until', p_until));
end;
$$;

create or replace function public.moderate_unban_user(p_user uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.has_permission('users.ban') then
    raise exception 'ERR_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  delete from public.user_bans where user_id = p_user;
  perform private.log_moderation('user.unban', 'profile', p_user::text, p_reason);
end;
$$;

revoke execute on function public.admin_set_role(uuid, text, boolean) from public, anon;
revoke execute on function public.admin_set_permission_override(uuid, text, boolean) from public, anon;
revoke execute on function public.moderate_ban_user(uuid, text, timestamptz) from public, anon;
revoke execute on function public.moderate_unban_user(uuid, text) from public, anon;
grant execute on function public.admin_set_role(uuid, text, boolean) to authenticated;
grant execute on function public.admin_set_permission_override(uuid, text, boolean) to authenticated;
grant execute on function public.moderate_ban_user(uuid, text, timestamptz) to authenticated;
grant execute on function public.moderate_unban_user(uuid, text) to authenticated;
