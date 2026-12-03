begin;
select plan(34);

select tests.as_postgres();
select tests.create_user('fatura-admin@example.com', array['admin']) as admin \gset
select tests.create_user('fatura-mod@example.com', array['moderator']) as moder \gset
select tests.create_user('fatura-sahip@example.com') as owner \gset
select tests.create_user('fatura-yonetici@example.com') as manager \gset
select tests.create_user('fatura-editor@example.com') as editor \gset

select tests.authenticate_as(:'owner');
select public.create_business_account('Fatura Kafe Ltd.') as biz \gset
select public.business_add_member(:'biz', 'fatura-yonetici@example.com', 'manager');
select public.business_add_member(:'biz', 'fatura-editor@example.com', 'editor');

-- Paket yönetimi
select tests.authenticate_as(:'moder');
select throws_ok($$ select public.admin_list_plans() $$, '42501', null, 'moderatör paketleri yönetemez');
select tests.authenticate_as(:'admin');
select throws_ok($$ select public.admin_save_plan('{"code": "pro", "price": 10, "billing_interval": "month",
  "features": {"max_photos": 10, "campaigns_per_month": 1, "uydurma": true}, "translations": {"tr": {"name": "Pro"}}}') $$,
  '22023', null, 'bilinmeyen paket özelliği reddedilir');
select throws_ok($$ select public.admin_save_plan('{"code": "pro", "price": 10, "billing_interval": "month",
  "features": {"max_photos": 10, "campaigns_per_month": 1}, "translations": {"tr": {"name": ""}}}') $$,
  '22023', null, 'Türkçe ad zorunlu');
select throws_ok($$ select public.admin_save_plan('{"code": "Pro Paket", "price": 10, "billing_interval": "month",
  "features": {"max_photos": 10, "campaigns_per_month": 1}, "translations": {"tr": {"name": "Pro"}}}') $$,
  '22023', null, 'geçersiz paket kodu reddedilir');
select public.admin_save_plan('{"code": "test_pro", "price": 499, "billing_interval": "month",
  "features": {"max_photos": 30, "campaigns_per_month": 4, "analytics": true, "review_replies": true},
  "translations": {"tr": {"name": "Test Pro", "description": "Deneme paketi"}, "en": {"name": "Test Pro"}}}') as pro \gset
select public.admin_save_plan('{"code": "test_gizli", "price": 99, "billing_interval": "month", "is_public": false,
  "features": {"max_photos": 10, "campaigns_per_month": 1}, "translations": {"tr": {"name": "Gizli"}}}') as hidden \gset
select is((select features ->> 'priority_listing' from public.subscription_plans where id = :'pro'), 'false',
  'eksik özellikler false olarak tamamlanır');
select id as free from public.subscription_plans where code = 'free' \gset
select throws_ok(format($$ select public.admin_save_plan(jsonb_build_object('id', %L, 'code', 'free', 'price', 50,
  'billing_interval', 'month', 'features', '{"max_photos": 5, "campaigns_per_month": 0}'::jsonb,
  'translations', '{"tr": {"name": "Ücretsiz"}}'::jsonb)) $$, :'free'), '22023', null, 'ücretsiz paketin fiyatı değiştirilemez');

-- İşletme paket talebi
select tests.authenticate_as(:'owner');
select ok((select bool_or(p ->> 'code' = 'test_pro') and not bool_or(p ->> 'code' = 'test_gizli')
  from jsonb_array_elements(public.business_billing(:'biz') -> 'plans') p), 'işletme yalnızca herkese açık paketleri görür');
select throws_ok(format($$ select public.business_request_plan(%L, %L) $$, :'biz', :'hidden'), '22023', null, 'gizli paket talep edilemez');
select throws_ok(format($$ select public.business_request_plan(%L, %L) $$, :'biz', :'free'), '22023', null, 'ücretsiz paket talep edilemez');
select public.business_request_plan(:'biz', :'pro', 'İlk talep') as req1 \gset
select public.business_request_plan(:'biz', :'pro', 'Havale ile ödeyeceğiz') as req \gset
select is((select status::text from public.plan_requests where id = :'req1'), 'cancelled', 'yeni talep öncekini iptal eder');
select tests.authenticate_as(:'editor');
select throws_ok(format($$ select public.business_request_plan(%L, %L) $$, :'biz', :'pro'), '42501', null, 'editör paket talep edemez');
select throws_ok(format($$ select public.business_billing(%L) $$, :'biz'), '42501', null, 'editör faturalamayı göremez');

select tests.authenticate_as(:'admin');
select is((public.admin_dashboard_counts() ->> 'pending_plan_requests')::int, 1, 'özette bekleyen talep sayılır');
select is((select r ->> 'requested_by_email' from jsonb_array_elements(public.admin_list_plan_requests()) r where r ->> 'id' = :'req'),
  'fatura-sahip@example.com', 'talep listesi talep edenin e-postasını gösterir');

-- Onay: abonelik + bekleyen ödeme + bildirim
select public.admin_review_plan_request(:'req', 'approve', 3, 'Havale bekleniyor') as sub \gset
select is((select status::text from public.business_subscriptions where id = :'sub'), 'active', 'onayla abonelik başlar');
select is((select amount from public.payments where reference_id = :'sub'), 1497.00::numeric, 'tutar = fiyat × ay, ödeme bekliyor');
select is((select status::text from public.payments where reference_id = :'sub'), 'pending', 'ödeme kaydı bekliyor durumunda');
select tests.as_postgres();
select is((private.business_features(:'biz') ->> 'max_photos')::int, 30, 'paket özellikleri hemen geçerli');
select is((select count(*)::int from public.notifications where user_id = :'owner' and type = 'subscription.activated'), 1,
  'sahibe etkinleştirme bildirimi gider');

-- Ödeme ve fatura
select tests.authenticate_as(:'admin');
select id as pay from public.payments where reference_id = :'sub' \gset
select throws_ok(format($$ select public.admin_record_invoice(%L, 'ABC2026000001') $$, :'pay'), '22023', null,
  'ödenmemiş kayda fatura eklenemez');
select throws_ok(format($$ select public.admin_mark_payment(%L, 'refunded') $$, :'pay'), '22023', null,
  'bekleyen ödeme iade edilemez');
select lives_ok(format($$ select public.admin_mark_payment(%L, 'succeeded', 'EFT-123', 'Garanti hesabına geldi') $$, :'pay'),
  'ödeme alındı olarak işaretlenir');
select ok((select paid_at is not null and provider_payment_id = 'EFT-123' from public.payments where id = :'pay'), 'ödeme zamanı ve referans kaydedilir');
select lives_ok(format($$ select public.admin_record_invoice(%L, 'ABC2026000001') $$, :'pay'), 'fatura numarası kaydedilir');

select tests.authenticate_as(:'owner');
select is((public.business_billing(:'biz') -> 'payments' -> 0 ->> 'invoice_number'), 'ABC2026000001', 'sahip ödeme ve faturayı görür');
select tests.authenticate_as(:'manager');
select is(jsonb_array_length(public.business_billing(:'biz') -> 'payments'), 0, 'yönetici ödeme geçmişini görmez');

-- Dönem sonunda kapatma
select tests.authenticate_as(:'owner');
select lives_ok(format($$ select public.business_set_cancel_at_period_end(%L, true) $$, :'biz'), 'sahip dönem sonunda kapatmayı seçer');
select tests.as_postgres();
update public.business_subscriptions set current_period_start = now() - interval '40 days', current_period_end = now() - interval '1 minute'
 where id = :'sub';
select private.expire_promotions();
select is((select status::text from public.business_subscriptions where id = :'sub'), 'canceled', 'dönem sonunda kapanır');
select is((private.business_features(:'biz') ->> 'max_photos')::int, 5, 'ücretsiz pakete dönülür');

-- Yenilenmeyen abonelik: ek süre → sona erme; uzatma yeniden etkinleştirir
select tests.authenticate_as(:'admin');
select public.admin_assign_subscription(:'biz', :'pro', 1, 499) as sub2 \gset
select tests.as_postgres();
update public.business_subscriptions set current_period_start = now() - interval '31 days', current_period_end = now() - interval '1 day'
 where id = :'sub2';
select private.expire_promotions();
select is((select status::text from public.business_subscriptions where id = :'sub2'), 'past_due', 'süresi dolan abonelik ek süreye girer');
select is((private.business_features(:'biz') ->> 'max_photos')::int, 30, 'ek sürede özellikler sürer');
select tests.authenticate_as(:'admin');
select public.admin_extend_subscription(:'sub2', 1, 499);
select is((select status::text from public.business_subscriptions where id = :'sub2'), 'active', 'uzatma aboneliği yeniden etkinleştirir');
select tests.as_postgres();
update public.business_subscriptions set current_period_end = now() - interval '4 days' where id = :'sub2';
select private.expire_promotions();
select private.expire_promotions();
select is((select status::text from public.business_subscriptions where id = :'sub2'), 'expired', 'ek süre bitince sona erer');

-- Ret
select tests.authenticate_as(:'owner');
select public.business_request_plan(:'biz', :'pro') as req2 \gset
select tests.authenticate_as(:'admin');
select public.admin_review_plan_request(:'req2', 'reject', null, 'Önce vergi bilgilerini tamamlayın');
select tests.as_postgres();
select is((select count(*)::int from public.notifications where user_id = :'owner' and type = 'plan_request.rejected'), 1,
  'ret bildirimi gider');

select * from finish();
rollback;
