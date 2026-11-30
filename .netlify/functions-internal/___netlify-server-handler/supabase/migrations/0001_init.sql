-- Sitewell schema. Runs on Supabase (free tier) and on the local PGlite demo database.
-- Every table has row-level security. User-scoped queries run as role `authenticated`
-- with request.jwt.claims set, so auth.uid() is enforced by Postgres, not app code.

-- Random tokens come from gen_random_uuid() (core Postgres), so no extensions are required.

-- ---------- members ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  business_name text not null default '',
  postal_address text not null default '',        -- CAN-SPAM / CASL sender identity
  website text not null default '',
  booking_url text not null default '',
  brand_color text not null default '#E7B85C' check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  logo_media_id uuid,
  locale text not null default 'en',
  region text not null default 'CA',
  theme text not null default 'system' check (theme in ('system','dark','light')),
  show_via_sitewell boolean not null default true,
  is_admin boolean not null default false,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
-- No table in this schema has a phone column. We never collect phone numbers.

create table public.invites (
  code text primary key,
  owner uuid references auth.users(id) on delete cascade,  -- null = issued by admin
  redeemed_by uuid unique references auth.users(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  ref_code text,
  status text not null default 'waiting' check (status in ('waiting','invited')),
  created_at timestamptz not null default now()
);

create table public.passkeys (
  id text primary key,                 -- credential id (base64url)
  user_id uuid not null references auth.users(id) on delete cascade,
  public_key bytea not null,
  counter bigint not null default 0,
  transports text[] not null default '{}',
  label text not null default 'Passkey',
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

-- Demo-mode email codes only (Supabase Auth handles codes in production). Stores a hash.
create table public.auth_codes (
  email text primary key,
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null
);

-- ---------- leads ----------
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source text not null check (source in ('osm','google','apple','azure','manual','demo')),
  source_ref text,                     -- provider place id (Google place_id may be stored indefinitely)
  place_key text not null,             -- normalized key used by Fair-Pitch Lock
  name text not null,
  category text not null default '',
  address text not null default '',
  city text not null default '',
  country_code text not null default '',
  lat double precision,
  lng double precision,
  website text,
  maps_url text,
  site_language text,
  stage text not null default 'found'
    check (stage in ('found','reported','replied','demo_sent','signed','archived')),
  score int check (score between 0 and 100),
  flags text[] not null default '{}',
  notes text not null default '',
  is_demo boolean not null default false,
  cache_expires_at timestamptz,        -- provider fields refreshed before this (Maps terms)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, place_key)
);
create index leads_owner_stage on public.leads(owner, stage);

create table public.media (
  id uuid primary key default gen_random_uuid(),
  owner uuid default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('photo','screenshot','logo')),
  mime text not null check (mime in ('image/jpeg','image/png','image/webp')),
  bytes bytea not null,
  width int, height int,
  is_stock boolean not null default false,
  credit text not null default '',
  created_at timestamptz not null default now()
);

create table public.audits (
  id uuid primary key default gen_random_uuid(),
  owner uuid references auth.users(id) on delete cascade,   -- null = public landing scan
  lead_id uuid references public.leads(id) on delete cascade,
  url text not null,
  final_url text,
  score int not null check (score between 0 and 100),
  categories jsonb not null default '{}',
  findings jsonb not null default '[]',
  meta jsonb not null default '{}',
  screenshot_media_id uuid references public.media(id) on delete set null,
  created_at timestamptz not null default now()
);
create index audits_lead on public.audits(lead_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  audit_id uuid not null references public.audits(id) on delete cascade,
  slug text not null unique default replace(gen_random_uuid()::text, '-', ''),
  language text not null default 'en',
  views int not null default 0,
  last_viewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.demos (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  slug text not null unique,
  config jsonb not null default '{}',
  published_at timestamptz,
  expires_at timestamptz,
  business_approved boolean not null default false,   -- only approved demos are indexable
  views int not null default 0,
  created_at timestamptz not null default now(),
  unique (lead_id)
);

create table public.proofs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  slug text not null unique default replace(gen_random_uuid()::text, '-', ''),
  before_audit_id uuid not null references public.audits(id) on delete cascade,
  after_audit_id uuid not null references public.audits(id) on delete cascade,
  seal text not null,                  -- HMAC over both audits; verified server-side
  indexable boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.outreach (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  to_email text not null default '',
  subject text not null,
  body text not null,
  language text not null default 'en',
  unsub_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.inbox (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  kind text not null check (kind in ('reply','booking','view','unsubscribe','removal')),
  from_name text not null default '',
  from_email text not null default '',
  message text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index inbox_owner on public.inbox(owner, created_at desc);

-- Do-not-contact. owner null = network-wide opt-out requested by the business itself.
create table public.dnc (
  id uuid primary key default gen_random_uuid(),
  owner uuid references auth.users(id) on delete cascade,
  domain text not null default '',
  email text not null default '',
  business_name text not null default '',
  city text not null default '',
  reason text not null default '',
  created_at timestamptz not null default now()
);
create unique index dnc_unique on public.dnc(coalesce(owner, '00000000-0000-0000-0000-000000000000'::uuid), domain, email, business_name);

-- Fair-Pitch Lock: one member per business for 30 days.
create table public.claims (
  place_key text primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete set null,
  claimed_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table public.events (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lead_id uuid references public.leads(id) on delete cascade,
  type text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index events_lead on public.events(lead_id, created_at desc);

-- ---------- system ----------
create table public.page_views (
  id bigint generated always as identity primary key,
  day date not null default current_date,
  path text not null,
  ref_host text not null default '',
  country text not null default '',
  visitor_hash text not null,          -- daily-rotating salted hash; no IP, no cookie
  created_at timestamptz not null default now()
);
create index page_views_day on public.page_views(day);

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  owner uuid references auth.users(id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}',
  status text not null default 'queued' check (status in ('queued','running','done','failed')),
  attempts int not null default 0,
  run_after timestamptz not null default now(),
  last_error text,
  created_at timestamptz not null default now()
);
create index jobs_ready on public.jobs(status, run_after);

-- ---------- row-level security ----------
do $$
declare t text;
begin
  foreach t in array array['profiles','invites','waitlist','passkeys','auth_codes','leads','media','audits',
    'reports','demos','proofs','outreach','inbox','dnc','claims','events','page_views','rate_limits','jobs']
  loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "own profile" on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
-- Members can edit their profile but never grant themselves admin.
create or replace function public.guard_admin() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' and new.is_admin is distinct from coalesce(old.is_admin, false) then
    raise exception 'is_admin is managed by the server';
  end if;
  return new;
end $$;
create trigger profiles_guard_admin before insert or update on public.profiles for each row execute function public.guard_admin();
create policy "own invites" on public.invites for select to authenticated
  using (owner = auth.uid() or redeemed_by = auth.uid());
create policy "own passkeys" on public.passkeys for select to authenticated using (user_id = auth.uid());
create policy "delete own passkeys" on public.passkeys for delete to authenticated using (user_id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['leads','media','reports','demos','proofs','outreach','events'] loop
    execute format('create policy "own rows" on public.%I for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid())', t);
  end loop;
end $$;
create policy "own audits" on public.audits for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own inbox" on public.inbox for select to authenticated using (owner = auth.uid());
create policy "insert own inbox" on public.inbox for insert to authenticated with check (owner = auth.uid());
create policy "update own inbox" on public.inbox for update to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own dnc" on public.dnc for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own claims" on public.claims for select to authenticated using (owner = auth.uid());
-- waitlist, auth_codes, page_views, rate_limits, jobs: no policies = server (service) only.

revoke all on all tables in schema public from anon;

-- ---------- functions (security definer, narrow on purpose) ----------
create or replace function public.try_claim(p_place_key text, p_lead uuid)
returns table (ok boolean, expires_at timestamptz)
language plpgsql security definer set search_path = public as $$
declare c public.claims;
begin
  select * into c from public.claims where place_key = p_place_key for update;
  if found and c.owner <> auth.uid() and c.expires_at > now() then
    return query select false, c.expires_at; return;
  end if;
  insert into public.claims(place_key, owner, lead_id, claimed_at, expires_at)
  values (p_place_key, auth.uid(), p_lead, now(), now() + interval '30 days')
  on conflict (place_key) do update set owner = excluded.owner, lead_id = excluded.lead_id,
    claimed_at = case when public.claims.owner = excluded.owner then public.claims.claimed_at else now() end,
    expires_at = excluded.expires_at
    where public.claims.owner = excluded.owner or public.claims.expires_at <= now();
  return query select true, now() + interval '30 days';
end $$;

-- Tells a member whether a business is locked by someone else, never by whom.
create or replace function public.claim_status(p_keys text[])
returns table (place_key text, locked boolean, mine boolean, expires_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.place_key, (c.owner <> auth.uid()), (c.owner = auth.uid()), c.expires_at
  from public.claims c where c.place_key = any(p_keys) and c.expires_at > now();
$$;

create or replace function public.release_claim(p_place_key text)
returns void language sql security definer set search_path = public as $$
  delete from public.claims where place_key = p_place_key and owner = auth.uid();
$$;

create or replace function public.opted_out(p_domains text[], p_names text[], p_emails text[] default '{}')
returns table (domain text, business_name text)
language sql stable security definer set search_path = public as $$
  select d.domain, d.business_name from public.dnc d
  where (d.owner is null or d.owner = auth.uid())
    and ((d.domain <> '' and d.domain = any(p_domains))
      or (d.business_name <> '' and lower(d.business_name) = any(select lower(x) from unnest(p_names) x))
      or (d.email <> '' and d.email = any(select lower(x) from unnest(p_emails) x)));
$$;

revoke execute on function public.try_claim, public.claim_status, public.release_claim, public.opted_out from anon, public;
grant execute on function public.try_claim, public.claim_status, public.release_claim, public.opted_out to authenticated;

-- updated_at
create or replace function public.touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger leads_touch before update on public.leads for each row execute function public.touch();
