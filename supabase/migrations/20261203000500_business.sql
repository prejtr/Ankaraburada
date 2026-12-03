-- =============================================================================
-- Ankara Burada · 0005 · İşletme hesapları ve üyeleri
-- =============================================================================

create table public.business_accounts (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 2 and 120),
  legal_name text check (char_length(legal_name) <= 200),
  tax_number text check (tax_number ~ '^[0-9]{10,11}$'),
  tax_office text,
  email text check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text,
  status text not null default 'active' check (status in ('active', 'suspended')),
  verified_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.business_members (
  business_id uuid not null references public.business_accounts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.business_member_role not null default 'editor',
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index business_members_user_idx on public.business_members (user_id);

create trigger business_accounts_updated_at before update on public.business_accounts
  for each row execute function private.set_updated_at();
create trigger business_accounts_audit after insert or update or delete on public.business_accounts
  for each row execute function private.audit_row();
create trigger business_members_audit after insert or update or delete on public.business_members
  for each row execute function private.audit_row();

-- -----------------------------------------------------------------------------
-- Yardımcı: kullanıcı bu işletmenin (en az verilen rolde) etkin üyesi mi?
-- Rol hiyerarşisi: owner > manager > editor
-- -----------------------------------------------------------------------------
create or replace function private.is_business_member(
  p_business uuid, p_min_role public.business_member_role default 'editor'
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.business_members m
    join public.business_accounts b on b.id = m.business_id
    where m.business_id = p_business
      and m.user_id = auth.uid()
      and b.status = 'active'
      and not private.is_banned(auth.uid())
      and case p_min_role
            when 'editor' then true
            when 'manager' then m.role in ('owner', 'manager')
            when 'owner' then m.role = 'owner'
          end
  );
$$;
revoke all on function private.is_business_member(uuid, public.business_member_role) from public;
grant execute on function private.is_business_member(uuid, public.business_member_role) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- İşletme hesabı oluşturma (kullanıcıyı owner yapar ve 'business' rolü verir)
-- -----------------------------------------------------------------------------
create or replace function public.create_business_account(
  p_display_name text, p_legal_name text default null, p_tax_number text default null,
  p_tax_office text default null, p_email text default null, p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not private.is_active_user() then
    raise exception 'ERR_NOT_AUTHORIZED' using errcode = '42501';
  end if;
  if (select count(*) from public.business_members where user_id = auth.uid() and role = 'owner') >= 5 then
    raise exception 'ERR_LIMIT: en fazla 5 işletme hesabı açılabilir' using errcode = '54000';
  end if;

  insert into public.business_accounts (display_name, legal_name, tax_number, tax_office, email, phone, created_by)
  values (p_display_name, p_legal_name, p_tax_number, p_tax_office, p_email, p_phone, auth.uid())
  returning id into v_id;

  insert into public.business_members (business_id, user_id, role) values (v_id, auth.uid(), 'owner');
  insert into public.user_roles (user_id, role_key) values (auth.uid(), 'business') on conflict do nothing;
  return v_id;
end;
$$;
revoke execute on function public.create_business_account(text, text, text, text, text, text) from public, anon;
grant execute on function public.create_business_account(text, text, text, text, text, text) to authenticated;

-- -----------------------------------------------------------------------------
-- RLS
-- -----------------------------------------------------------------------------
alter table public.business_accounts enable row level security;
alter table public.business_members enable row level security;

create policy business_accounts_read on public.business_accounts for select
  using (
    (select private.is_business_member(id))
    or (select private.has_permission('businesses.manage'))
    or (select private.has_permission('claims.review'))
  );
create policy business_accounts_update on public.business_accounts for update
  using ((select private.is_business_member(id, 'owner')) or (select private.has_permission('businesses.manage')))
  with check ((select private.is_business_member(id, 'owner')) or (select private.has_permission('businesses.manage')));
create policy business_accounts_admin_delete on public.business_accounts for delete
  using ((select private.has_permission('businesses.manage')));

-- Sahipler status/verified_at alanlarını değiştiremez (yalnızca personel).
create or replace function private.guard_business_account_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Sistem bağlamı (SECURITY DEFINER RPC'ler, trigger'lar, service_role) korumadan muaftır;
  -- bu fonksiyonlar kendi yetki kontrollerini yapar.
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if not private.has_permission('businesses.manage') and (
    new.status is distinct from old.status or new.verified_at is distinct from old.verified_at
    or new.created_by is distinct from old.created_by
  ) then
    raise exception 'ERR_PROTECTED_FIELD' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger business_accounts_guard before update on public.business_accounts
  for each row execute function private.guard_business_account_update();

create policy business_members_read on public.business_members for select
  using (
    user_id = (select auth.uid())
    or (select private.is_business_member(business_id))
    or (select private.has_permission('businesses.manage'))
  );
create policy business_members_manage on public.business_members for all
  using ((select private.is_business_member(business_id, 'owner')) or (select private.has_permission('businesses.manage')))
  with check ((select private.is_business_member(business_id, 'owner')) or (select private.has_permission('businesses.manage')));

-- Hesap doğrudan insert ile değil, create_business_account ile oluşturulur.
revoke insert on public.business_accounts from anon, authenticated;
