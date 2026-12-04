-- Aşama 11: ölçüm uç noktasına kaynak başına oran sınırı.
-- Cihaz kimliğini her istekte değiştiren biri tekilleştirmeyi atlatabilir; bu yüzden ayrıca
-- istemci IP'sinin karması başına 10 dakikalık pencerede olay sayısı sınırlanır.
-- Gizlilik: IP saklanmaz. Edge Function IP'yi günlük değişen gizli tuzla karmalar; sayaçlar
-- yalnızca bu tabloda ve en fazla 1 saat tutulur. Mobil operatörlerde çok sayıda kullanıcı aynı
-- IP'yi paylaştığı (CGNAT) için sınır geniştir.

create table private.track_rate (
  rate_key text not null,
  window_start timestamptz not null,
  events int not null default 0,
  primary key (rate_key, window_start)
);
alter table private.track_rate enable row level security;
revoke all on private.track_rate from public, anon, authenticated;

create or replace function public.track_events_limited(p_device_hash text, p_events jsonb, p_rate_key text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := date_bin('10 minutes', now(), timestamptz '2000-01-01');
  v_n int := least(coalesce(jsonb_array_length(p_events), 0), 50);
  v_total int;
  c_limit constant int := 1200;
begin
  if p_rate_key is null or p_rate_key !~ '^[0-9a-f]{64}$' then
    raise exception 'ERR_VALIDATION: Geçersiz kaynak anahtarı' using errcode = '22023';
  end if;
  insert into private.track_rate as t (rate_key, window_start, events)
  values (p_rate_key, v_window, v_n)
  on conflict (rate_key, window_start) do update set events = t.events + excluded.events
  returning events into v_total;
  if v_total > c_limit then
    return 0;  -- sessizce yok sayılır; saldırgana sınırın değeri bildirilmez
  end if;
  return public.track_events(p_device_hash, p_events);
end;
$$;

revoke all on function public.track_events_limited(text, jsonb, text) from public, anon, authenticated;
grant execute on function public.track_events_limited(text, jsonb, text) to service_role;

create or replace function private.purge_track_rate()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.track_rate where window_start < now() - interval '1 hour';
$$;
revoke all on function private.purge_track_rate() from public, anon, authenticated;

select cron.schedule('ab-purge-track-rate', '7 * * * *', 'select private.purge_track_rate()');
