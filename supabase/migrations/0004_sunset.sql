-- Golden Coast: west coast sunsets alongside east coast sunrises.
--
-- Every score row now belongs to an event ('sunrise' | 'sunset'). A spot lists the events it is
-- forecast for (Kanyakumari has both). Each scheduled run scores one event.
--
-- Column names are kept for compatibility. For a sunset row:
--   scores.sunrise     = sunset time
--   scores.sunrise_az  = sunset azimuth
--   scores.civil_dawn  = civil dusk (end of civil twilight)

-- ── Spots ──
alter table public.spots add column if not exists events text[] not null default '{sunrise}';
alter table public.spots drop constraint if exists spots_events_check;
alter table public.spots add constraint spots_events_check
  check (events <@ array['sunrise', 'sunset']::text[] and cardinality(events) > 0);
alter table public.spots drop constraint if exists spots_region_check;
alter table public.spots add constraint spots_region_check
  check (region in ('north', 'central', 'south', 'konkan', 'goa', 'karnataka', 'kerala'));

-- ── Runs + scores ──
alter table public.forecast_runs add column if not exists event text not null default 'sunrise';
alter table public.scores add column if not exists event text not null default 'sunrise';
alter table public.scores drop constraint if exists scores_event_check;
alter table public.scores add constraint scores_event_check check (event in ('sunrise', 'sunset'));
alter table public.scores drop constraint if exists scores_run_id_spot_id_target_date_key;
alter table public.scores drop constraint if exists scores_run_spot_date_event_key;
alter table public.scores add constraint scores_run_spot_date_event_key unique (run_id, spot_id, target_date, event);
drop index if exists public.scores_date_spot_run_idx;
create index if not exists scores_date_event_spot_run_idx on public.scores (target_date, event, spot_id, run_id desc);

drop view if exists public.latest_scores;
create view public.latest_scores with (security_invoker = true) as
select distinct on (s.spot_id, s.target_date, s.event)
  s.*,
  r.run_time,
  sp.slug, sp.name, sp.region, sp.state, sp.lat, sp.lon, sp.coast_order, sp.facing_az, sp.events
from public.scores s
join public.forecast_runs r on r.id = s.run_id
join public.spots sp on sp.id = s.spot_id
order by s.spot_id, s.target_date, s.event, s.run_id desc;
grant select on public.latest_scores to anon, authenticated, service_role;

create or replace function public.ingest_run(p_key text, p_models text[], p_scores jsonb)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare v_run bigint;
begin
  perform private.require_key(p_key);

  insert into public.forecast_runs (models, spot_count, event)
  values (p_models, jsonb_array_length(p_scores), coalesce(p_scores -> 0 ->> 'event', 'sunrise'))
  returning id into v_run;

  insert into public.scores (
    run_id, spot_id, target_date, event, lead_days, sunrise, sunrise_az, civil_dawn,
    p_sun, colour, confidence, agreement, peak_start, peak_end, label,
    factors, layers, features, model_version)
  select v_run, x.spot_id, x.target_date, coalesce(x.event, 'sunrise'), x.lead_days, x.sunrise, x.sunrise_az, x.civil_dawn,
         x.p_sun, x.colour, x.confidence, x.agreement, x.peak_start, x.peak_end, x.label,
         x.factors, x.layers, x.features, x.model_version
  from jsonb_to_recordset(p_scores) as x(
    spot_id smallint, target_date date, event text, lead_days smallint, sunrise timestamptz,
    sunrise_az real, civil_dawn timestamptz, p_sun real, colour smallint,
    confidence real, agreement real, peak_start timestamptz, peak_end timestamptz,
    label text, factors jsonb, layers jsonb, features jsonb, model_version text);

  return v_run;
end;
$$;

-- ── Near me ──
drop function if exists public.best_near(double precision, double precision, double precision, date);
create or replace function public.best_near(p_lat double precision, p_lon double precision,
                                            p_radius_km double precision, p_date date,
                                            p_event text default 'sunrise')
returns table (
  slug text, name text, region text, state text, lat double precision, lon double precision,
  distance_km double precision, colour smallint, p_sun real, confidence real, label text,
  sunrise timestamptz, peak_start timestamptz, peak_end timestamptz, event text)
language sql
stable
set search_path = ''
as $$
  select l.slug, l.name, l.region, l.state, l.lat, l.lon,
         extensions.st_distance(
           extensions.st_makepoint(l.lon, l.lat)::extensions.geography,
           extensions.st_makepoint(p_lon, p_lat)::extensions.geography) / 1000.0 as distance_km,
         l.colour, l.p_sun, l.confidence, l.label, l.sunrise, l.peak_start, l.peak_end, l.event
  from public.latest_scores l
  where l.target_date = p_date
    and l.event = p_event
    and extensions.st_dwithin(
          extensions.st_makepoint(l.lon, l.lat)::extensions.geography,
          extensions.st_makepoint(p_lon, p_lat)::extensions.geography,
          p_radius_km * 1000.0)
  order by l.colour desc, distance_km asc;
$$;
grant execute on function public.best_near(double precision, double precision, double precision, date, text) to anon, authenticated;

-- ── Ratings ──
alter table public.ratings add column if not exists event text not null default 'sunrise';
alter table public.ratings drop constraint if exists ratings_event_check;
alter table public.ratings add constraint ratings_event_check check (event in ('sunrise', 'sunset'));
alter table public.ratings drop constraint if exists ratings_device_id_spot_id_date_key;
alter table public.ratings drop constraint if exists ratings_device_spot_date_event_key;
alter table public.ratings add constraint ratings_device_spot_date_event_key unique (device_id, spot_id, date, event);

drop function if exists public.submit_rating(uuid, text, date, boolean, smallint, text, real);
create or replace function public.submit_rating(
  p_device uuid, p_slug text, p_date date, p_sun_visible boolean, p_stars smallint,
  p_photo_path text default null, p_colourfulness real default null, p_event text default 'sunrise')
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_spot  smallint;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_id    bigint;
begin
  select id into v_spot from public.spots where slug = p_slug and p_event = any (events);
  if v_spot is null then raise exception 'unknown spot'; end if;
  if p_date < v_today - 2 or p_date > v_today then raise exception 'date out of range'; end if;
  if p_stars < 1 or p_stars > 5 then raise exception 'stars out of range'; end if;
  if p_photo_path is not null and p_photo_path !~ '^ratings/[0-9a-f-]{36}/[A-Za-z0-9._-]+$' then
    raise exception 'bad photo path';
  end if;

  insert into public.ratings (spot_id, date, event, device_id, sun_visible, stars, photo_path, colourfulness)
  values (v_spot, p_date, p_event, p_device, p_sun_visible, p_stars, p_photo_path, p_colourfulness)
  on conflict (device_id, spot_id, date, event) do update
    set sun_visible = excluded.sun_visible,
        stars = excluded.stars,
        photo_path = coalesce(excluded.photo_path, public.ratings.photo_path),
        colourfulness = coalesce(excluded.colourfulness, public.ratings.colourfulness)
  returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.submit_rating(uuid, text, date, boolean, smallint, text, real, text) from public;
grant execute on function public.submit_rating(uuid, text, date, boolean, smallint, text, real, text) to anon, authenticated;

drop function if exists public.spot_ratings(text, integer);
create or replace function public.spot_ratings(p_slug text, p_limit integer default 12)
returns table (date date, sun_visible boolean, stars smallint, photo_path text,
               colourfulness real, created_at timestamptz, event text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.date, r.sun_visible, r.stars, r.photo_path, r.colourfulness, r.created_at, r.event
  from public.ratings r join public.spots s on s.id = r.spot_id
  where s.slug = p_slug
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;
revoke all on function public.spot_ratings(text, integer) from public;
grant execute on function public.spot_ratings(text, integer) to anon, authenticated;

create or replace function public.accuracy_summary()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with joined as (
    select r.sun_visible, r.stars, l.p_sun, l.colour, l.region, l.event
    from public.ratings r
    join public.latest_scores l on l.spot_id = r.spot_id and l.target_date = r.date and l.event = r.event
  )
  select jsonb_build_object(
    'ratings', (select count(*) from public.ratings),
    'matched', count(*),
    'brier', avg(power(p_sun - case when sun_visible then 1 else 0 end, 2)),
    'hit_rate', avg(case when (p_sun >= 0.5) = sun_visible then 1.0 else 0.0 end),
    'colour_mae', avg(abs(colour - (stars - 1) * 25)),
    'by_region', coalesce((
      select jsonb_object_agg(region, n) from (
        select region, count(*) as n from joined group by region) g), '{}'::jsonb),
    'by_event', coalesce((
      select jsonb_object_agg(event, n) from (
        select event, count(*) as n from joined group by event) e), '{}'::jsonb)
  )
  from joined;
$$;

-- ── Sync: one run per event ──
alter table private.sync_log add column if not exists event text not null default 'sunrise';

drop function if exists public.sync_begin(text);
create or replace function public.sync_begin(p_trigger text, p_event text default 'sunrise')
returns bigint
language sql
security definer
set search_path = ''
as $$
  insert into private.sync_log (trigger, event) values (left(p_trigger, 40), p_event) returning id;
$$;
revoke all on function public.sync_begin(text, text) from public, anon, authenticated;
grant execute on function public.sync_begin(text, text) to service_role;

drop function if exists public.sync_status();
create or replace function public.sync_status(p_event text default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'last_success', (select max(finished_at) from private.sync_log where ok and (p_event is null or event = p_event)),
    'last_run',     (select max(run_time) from public.forecast_runs where p_event is null or event = p_event),
    'last_failed',  coalesce((select not ok from private.sync_log
                              where finished_at is not null and (p_event is null or event = p_event)
                              order by id desc limit 1), false));
$$;
revoke all on function public.sync_status(text) from public;
grant execute on function public.sync_status(text) to anon, authenticated, service_role;

drop function if exists private.trigger_refresh(text);
create or replace function private.trigger_refresh(p_trigger text, p_event text default 'sunrise')
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text := (select decrypted_secret from vault.decrypted_secrets where name = 'sunrise_project_url');
  v_key text := (select decrypted_secret from vault.decrypted_secrets where name = 'sunrise_cron_key');
begin
  if v_url is null or v_key is null then
    raise exception 'auto-sync secrets missing: run supabase/setup-auto-sync.sql';
  end if;
  return net.http_post(
    url := v_url || '/functions/v1/sunrise-refresh',
    body := jsonb_build_object('trigger', p_trigger, 'event', p_event),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', v_key),
    timeout_milliseconds := 30000);
end;
$$;
revoke all on function private.trigger_refresh(text, text) from public;

-- ── Sunset schedule (UTC). IST = UTC + 5:30. Sunrise jobs are unchanged. ──
select cron.schedule('sunset-morning',   '30 2 * * *',  $$select private.trigger_refresh('morning', 'sunset')$$);   --  8:00 AM IST
select cron.schedule('sunset-afternoon', '30 9 * * *',  $$select private.trigger_refresh('afternoon', 'sunset')$$); --  3:00 PM IST
select cron.schedule('sunset-retry',     '0 11 * * *',  $$select private.trigger_refresh('retry', 'sunset')$$);     --  4:30 PM IST, only if needed
select cron.schedule('sunset-evening',   '5 15 * * *',  $$select private.trigger_refresh('evening', 'sunset')$$);   --  8:35 PM IST, plans tomorrow
