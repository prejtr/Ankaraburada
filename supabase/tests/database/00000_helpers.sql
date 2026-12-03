-- Test yardımcıları. Bu dosya diğer testlerden önce çalışır ve yardımcıları kalıcı oluşturur.
create extension if not exists pgtap with schema extensions;
create schema if not exists tests;
grant usage on schema tests to anon, authenticated;

-- Test kullanıcısı oluşturur (profil + 'user' rolü trigger ile gelir), ek rolleri ekler.
create or replace function tests.create_user(p_email text, p_roles text[] default '{}')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  r text;
begin
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', p_email, '',
          '{}'::jsonb, jsonb_build_object('display_name', split_part(p_email, '@', 1)), now(), now());
  foreach r in array p_roles loop
    insert into public.user_roles (user_id, role_key) values (v_id, r) on conflict do nothing;
  end loop;
  return v_id;
end;
$$;

create or replace function tests.authenticate_as(p_user uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

create or replace function tests.as_anon()
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  perform set_config('role', 'anon', true);
end;
$$;

create or replace function tests.as_postgres()
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'postgres', true);
end;
$$;

create or replace function tests.place_id(p_slug text)
returns uuid
language sql
security definer
set search_path = ''
as $$ select id from public.places where slug = p_slug $$;

grant execute on all functions in schema tests to anon, authenticated;

begin;
select plan(1);
select pass('test yardımcıları hazır');
select * from finish();
rollback;
