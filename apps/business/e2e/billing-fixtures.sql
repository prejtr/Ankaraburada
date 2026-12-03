-- Faturalama uçtan uca akışı öncesi temizlik (yalnızca yerel; tekrar çalıştırılabilir)
--   psql "$DB_URL" -f apps/business/e2e/billing-fixtures.sql
delete from public.invoices where payment_id in (select py.id from public.payments py
  join public.business_accounts b on b.id = py.business_id where b.display_name like 'E2E Fatura%');
delete from public.payments where business_id in (select id from public.business_accounts where display_name like 'E2E Fatura%');
delete from public.business_accounts where display_name like 'E2E Fatura%';
delete from auth.users where email like 'e2e-bill-%@example.com';
delete from public.subscription_plan_translations where plan_id in (select id from public.subscription_plans where code = 'e2e_fatura');
delete from public.subscription_plans where code = 'e2e_fatura';
