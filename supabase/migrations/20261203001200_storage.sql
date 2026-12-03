-- =============================================================================
-- Ankara Burada · 0012 · Storage bucket'ları ve erişim politikaları
--
--  place-media    (public)  Onaylı mekan/etkinlik/reklam görselleri. Yalnızca personel
--                           ve Edge Function (service_role) yazar.
--  user-uploads   (private) Kullanıcı/işletme yüklemeleri: {user_id}/... yolunda.
--                           Moderasyon onayı sonrası Edge Function place-media'ya kopyalar.
--  avatars        (public)  Profil fotoğrafları: {user_id}/... yolunda.
--  business-docs  (private) Sahiplik belgeleri: {business_id}/... yolunda.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('place-media', 'place-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('user-uploads', 'user-uploads', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('business-docs', 'business-docs', false, 10485760, array['image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- place-media: okuma herkese açık (public bucket), yazma yalnızca personel
create policy "place-media staff write" on storage.objects for insert to authenticated
  with check (bucket_id = 'place-media' and (select private.has_permission('places.manage')));
create policy "place-media staff update" on storage.objects for update to authenticated
  using (bucket_id = 'place-media' and (select private.has_permission('places.manage')));
create policy "place-media staff delete" on storage.objects for delete to authenticated
  using (bucket_id = 'place-media' and (select private.has_permission('places.manage')));

-- user-uploads: kullanıcı yalnızca kendi klasörüne yazar ve kendi dosyalarını görür
create policy "user-uploads own insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_user())
  );
create policy "user-uploads own read" on storage.objects for select to authenticated
  using (
    bucket_id = 'user-uploads'
    and ((storage.foldername(name))[1] = (select auth.uid())::text
         or (select private.has_permission('photos.moderate')))
  );
create policy "user-uploads own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'user-uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- avatars: herkes okur, kullanıcı kendi klasörünü yönetir
create policy "avatars own insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars own update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- business-docs: işletme sahibi kendi klasörüne yükler; sahip ve başvuru inceleyen personel okur
create or replace function private.try_uuid(p text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;
grant execute on function private.try_uuid(text) to authenticated;

create policy "business-docs owner insert" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'business-docs'
    and (select private.is_business_member(private.try_uuid((storage.foldername(name))[1]), 'owner'))
  );
create policy "business-docs read" on storage.objects for select to authenticated
  using (
    bucket_id = 'business-docs'
    and ((select private.is_business_member(private.try_uuid((storage.foldername(name))[1]), 'owner'))
         or (select private.has_permission('claims.review')))
  );
create policy "business-docs owner delete" on storage.objects for delete to authenticated
  using (
    bucket_id = 'business-docs'
    and (select private.is_business_member(private.try_uuid((storage.foldername(name))[1]), 'owner'))
  );
