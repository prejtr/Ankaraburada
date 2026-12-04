-- Aşama 11: kiracılar arası erişim (IDOR) denetimi. Bir kullanıcı/işletme başkasının
-- verisini okuyamaz, değiştiremez; yetki yükseltme yolları kapalıdır.
begin;
select plan(22);

select tests.as_postgres();
select tests.create_user('ali@example.com') as ali \gset
select tests.create_user('ayse@example.com') as ayse \gset
select tests.create_user('sahip-a@example.com') as owner_a \gset
select tests.create_user('sahip-b@example.com') as owner_b \gset

insert into public.notifications (user_id, type, title) values (:'ali', 'test', 'Ali için');
insert into public.push_tokens (user_id, token, platform) values (:'ali', 'ExponentPushToken[ali]', 'ios');
insert into public.favorites (user_id, place_id) values (:'ali', tests.place_id('demo-kent-muzesi'));
insert into storage.objects (bucket_id, name, owner) values ('user-uploads', :'ali' || '/foto.jpg', :'ali');

select tests.authenticate_as(:'owner_a');
select public.create_business_account('Kiracı A Ltd.') as biz_a \gset
select tests.authenticate_as(:'owner_b');
select public.create_business_account('Kiracı B Ltd.') as biz_b \gset
select tests.as_postgres();
insert into storage.objects (bucket_id, name, owner) values ('business-docs', :'biz_a' || '/vergi.pdf', :'owner_a');
insert into public.payments (business_id, purpose, amount, currency, status, provider)
values (:'biz_a', 'subscription', 100, 'TRY', 'pending', 'manual');

-- Kişisel veriler
select tests.authenticate_as(:'ayse');
select is((select count(*)::int from public.notifications where user_id = :'ali'), 0, 'başkasının bildirimleri görünmez');
select is((select count(*)::int from public.push_tokens where user_id = :'ali'), 0, 'başkasının bildirim jetonu görünmez');
select is((select count(*)::int from public.favorites where user_id = :'ali'), 0, 'başkasının favorileri görünmez');
select is((select count(*)::int from public.user_settings where user_id = :'ali'), 0, 'başkasının ayarları görünmez');
select throws_ok(format($$ insert into public.notifications (user_id, type, title) values (%L, 'sahte', 'x') $$, :'ali'),
  '42501', null, 'başkasına bildirim yazılamaz');
select throws_ok(format($$ insert into public.favorites (user_id, place_id) values (%L, tests.place_id('demo-kent-muzesi')) $$, :'ali'),
  '42501', null, 'başkası adına favori eklenemez');
update public.profiles set display_name = 'Ele geçirildi' where id = :'ali';
delete from public.push_tokens where user_id = :'ali';
select tests.as_postgres();
select isnt((select display_name from public.profiles where id = :'ali'), 'Ele geçirildi', 'başkasının profili değiştirilemez');
select is((select count(*)::int from public.push_tokens where user_id = :'ali'), 1, 'başkasının jetonu silinemez');

-- Dosyalar
select tests.authenticate_as(:'ayse');
select is((select count(*)::int from storage.objects where bucket_id = 'user-uploads' and name like :'ali' || '/%'), 0,
  'başkasının yüklemeleri okunamaz');
select throws_ok(format($$ insert into storage.objects (bucket_id, name, owner) values ('user-uploads', %L, %L) $$,
  :'ali' || '/sahte.jpg', :'ayse'), '42501', null, 'başkasının klasörüne yüklenemez');

-- Yetki yükseltme
select throws_ok(format($$ insert into public.user_roles (user_id, role_key) values (%L, 'admin') $$, :'ayse'),
  '42501', null, 'kullanıcı kendine admin rolü veremez');
select throws_ok(format($$ select public.admin_set_role(%L, 'admin', true) $$, :'ayse'), '42501', null, 'admin_set_role yalnızca admin');
select throws_ok(format($$ insert into public.user_permission_overrides (user_id, permission_key, granted) values (%L, 'places.manage', true) $$, :'ayse'),
  '42501', null, 'kullanıcı kendine izin tanımlayamaz');
update public.places set status = 'archived' where slug = 'demo-kent-muzesi';
select tests.as_postgres();
select is((select status::text from public.places where slug = 'demo-kent-muzesi'), 'published', 'sıradan kullanıcı mekan durumunu değiştiremez');

-- İşletmeler arası
select tests.authenticate_as(:'owner_b');
select is((select count(*)::int from public.business_members where business_id = :'biz_a'), 0, 'başka işletmenin ekibi görünmez');
select is((select count(*)::int from public.payments where business_id = :'biz_a'), 0, 'başka işletmenin ödemeleri görünmez');
select is((select count(*)::int from storage.objects where bucket_id = 'business-docs' and name like :'biz_a' || '/%'), 0,
  'başka işletmenin belgeleri okunamaz');
select throws_ok(format($$ select public.business_billing(%L) $$, :'biz_a'), '42501', null, 'başka işletmenin faturalaması okunamaz');
select throws_ok(format($$ select public.business_add_member(%L, 'sahip-b@example.com', 'owner') $$, :'biz_a'),
  '42501', null, 'başka işletmeye kendini ekleyemez');
select throws_ok(format($$ select public.business_request_plan(%L, (select id from public.subscription_plans where code = 'free')) $$, :'biz_a'),
  '42501', null, 'başka işletme adına paket talep edilemez');
update public.business_accounts set display_name = 'Ele geçirildi' where id = :'biz_a';
select tests.as_postgres();
select is((select display_name from public.business_accounts where id = :'biz_a'), 'Kiracı A Ltd.', 'başka işletmenin bilgileri değiştirilemez');

-- Ziyaretçi
select tests.as_anon();
select throws_ok($$ insert into public.reports (target_type, target_id, reason) values ('place', gen_random_uuid(), 'spam') $$,
  '42501', null, 'ziyaretçi doğrudan yazamaz');

select * from finish();
rollback;
