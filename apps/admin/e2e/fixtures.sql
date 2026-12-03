-- Yönetim paneli uçtan uca testi için YEREL veritabanına örnek kuyruk verisi ekler.
-- Yalnızca yerel/geliştirme veritabanında çalıştırın (demo mekanlara bağlıdır).
--   psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f apps/admin/e2e/fixtures.sql
-- Tüm kayıtlar "e2e" önekli kullanıcılara bağlıdır; temizlik dosyanın başında yapılır.
delete from public.business_accounts where id = '00000000-0000-0000-0000-00000000e2b1';
delete from auth.users where email like 'e2e-%@example.com';
delete from public.places where slug like 'e2e-%';
delete from public.events where slug like 'e2e-%';

-- Kullanıcılar: yorumcu ve işletme sahibi
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'e2e-yorumcu@example.com', '', '{}', '{"display_name": "E2E Yorumcu"}', now(), now()),
  ('00000000-0000-0000-0000-00000000e202', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'e2e-isletme@example.com', '', '{}', '{"display_name": "E2E İşletme"}', now(), now());

-- İncelemeye düşmüş yorum (bağlantı içeriyor → otomatik pending)
insert into public.reviews (place_id, user_id, rating, body, locale)
select id, '00000000-0000-0000-0000-00000000e201', 5, 'E2E: harika yer, ayrıntılar www.ornek.com adresinde', 'tr'
from public.places where slug = 'demo-kahve-evi';

-- Mekan önerisi
insert into public.place_suggestions (submitted_by, name, address, note)
values ('00000000-0000-0000-0000-00000000e201', 'E2E Önerilen Kitapçı', 'Kızılay, Çankaya', 'E2E: yeni açılmış bir kitapçı');

-- İşletme hesabı + sahiplik başvurusu + kampanya + düzenleme talebi
insert into public.business_accounts (id, display_name, created_by)
values ('00000000-0000-0000-0000-00000000e2b1', 'E2E Kahve Ltd.', '00000000-0000-0000-0000-00000000e202');
insert into public.business_members (business_id, user_id, role)
values ('00000000-0000-0000-0000-00000000e2b1', '00000000-0000-0000-0000-00000000e202', 'owner');
insert into public.business_claims (business_id, place_id, submitted_by, contact_name, contact_phone, role_at_business, note)
select '00000000-0000-0000-0000-00000000e2b1', id, '00000000-0000-0000-0000-00000000e202', 'E2E Sahip', '+90 312 111 22 33', 'Kurucu', 'E2E: sahiplik başvurusu'
from public.places where slug = 'demo-kent-parki';

-- İşletmeye zaten bağlı bir mekan: düzenleme talebi ve kampanya
update public.places set business_id = '00000000-0000-0000-0000-00000000e2b1' where slug = 'demo-gol-piknik-alani';
insert into public.place_edit_requests (place_id, business_id, requested_by, changes)
select id, '00000000-0000-0000-0000-00000000e2b1', '00000000-0000-0000-0000-00000000e202',
       '{"address": "Gölbaşı Sahil Yolu No: 5 (E2E)", "translations": {"tr": {"short_description": "E2E: göl kenarında piknik alanı"}}}'::jsonb
from public.places where slug = 'demo-gol-piknik-alani';
insert into public.campaigns (id, business_id, place_id, starts_at, ends_at, created_by)
select '00000000-0000-0000-0000-00000000e2c1', '00000000-0000-0000-0000-00000000e2b1', id, now(), now() + interval '14 days',
       '00000000-0000-0000-0000-00000000e202'
from public.places where slug = 'demo-gol-piknik-alani';
insert into public.campaign_translations (campaign_id, locale, title, body)
values ('00000000-0000-0000-0000-00000000e2c1', 'tr', 'E2E Hafta sonu çay ikramı', 'E2E: Hafta sonu gelen ziyaretçilere çay ikramı.');
