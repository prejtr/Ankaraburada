-- Reklam akışı E2E testi öncesi/sonrası temizlik (tekrar çalıştırılabilir)
delete from public.ad_stats_daily where subject_id in (
  select id from public.advertisements where advertiser_name like 'E2E%'
  union select s.id from public.sponsored_places s join public.places p on p.id = s.place_id
   where p.slug = 'demo-kent-muzesi' and s.scope = 'category');
delete from public.ad_events_raw where subject_id in (
  select id from public.advertisements where advertiser_name like 'E2E%'
  union select s.id from public.sponsored_places s join public.places p on p.id = s.place_id
   where p.slug = 'demo-kent-muzesi' and s.scope = 'category');
delete from public.advertisements where advertiser_name like 'E2E%';
delete from public.sponsored_places
 where scope = 'category' and place_id = (select id from public.places where slug = 'demo-kent-muzesi');
