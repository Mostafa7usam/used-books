-- My Bookshelf: phase 1 schema (listings and search)
-- Books are shared catalogue entries; listings are physical copies for sale.
-- Every listing belongs to a store; a store may be unclaimed (owner_id null)
-- so the later claim-your-store flow needs no schema rewrite.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------------------
-- Text normalization for typo-tolerant search (Arabic + English)
-- ---------------------------------------------------------------------------

-- unaccent() is only STABLE; wrap it with an explicit dictionary so the
-- result can be IMMUTABLE and used in generated columns and indexes.
create or replace function public.immutable_unaccent(text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, $1)
$$;

create or replace function public.norm_text(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select nullif(btrim(regexp_replace(
    translate(
      -- strip Arabic diacritics (tashkeel), superscript alef and tatweel
      regexp_replace(
        lower(public.immutable_unaccent(coalesce(input, ''))),
        '[\u064B-\u065F\u0670\u0640]', '', 'g'
      ),
      -- fold alef forms, ta marbuta, alef maqsura, hamza seats; Arabic-Indic
      -- and Persian digits to ASCII
      'أإآٱةىؤئ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹',
      'ااااهيوي01234567890123456789'
    ),
    '[^a-z0-9\u0621-\u064A]+', ' ', 'g'
  )), '')
$$;

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('user', 'admin');
create type public.store_status as enum ('claimed', 'unclaimed');
create type public.store_source as enum ('self', 'facebook');
create type public.book_condition as enum ('new', 'like_new', 'good', 'fair');
create type public.listing_status as enum ('active', 'reserved', 'sold', 'removed');
create type public.request_status as enum ('pending', 'accepted', 'declined', 'completed', 'cancelled');

-- The 27 governorates of Egypt
create table public.cities (
  slug text primary key,
  name_en text not null,
  name_ar text not null
);

insert into public.cities (slug, name_en, name_ar) values
  ('cairo', 'Cairo', 'القاهرة'),
  ('giza', 'Giza', 'الجيزة'),
  ('alexandria', 'Alexandria', 'الإسكندرية'),
  ('qalyubia', 'Qalyubia', 'القليوبية'),
  ('sharqia', 'Sharqia', 'الشرقية'),
  ('dakahlia', 'Dakahlia', 'الدقهلية'),
  ('gharbia', 'Gharbia', 'الغربية'),
  ('monufia', 'Monufia', 'المنوفية'),
  ('beheira', 'Beheira', 'البحيرة'),
  ('kafr-el-sheikh', 'Kafr El Sheikh', 'كفر الشيخ'),
  ('damietta', 'Damietta', 'دمياط'),
  ('port-said', 'Port Said', 'بورسعيد'),
  ('ismailia', 'Ismailia', 'الإسماعيلية'),
  ('suez', 'Suez', 'السويس'),
  ('faiyum', 'Faiyum', 'الفيوم'),
  ('beni-suef', 'Beni Suef', 'بني سويف'),
  ('minya', 'Minya', 'المنيا'),
  ('asyut', 'Asyut', 'أسيوط'),
  ('sohag', 'Sohag', 'سوهاج'),
  ('qena', 'Qena', 'قنا'),
  ('luxor', 'Luxor', 'الأقصر'),
  ('aswan', 'Aswan', 'أسوان'),
  ('red-sea', 'Red Sea', 'البحر الأحمر'),
  ('new-valley', 'New Valley', 'الوادي الجديد'),
  ('matrouh', 'Matrouh', 'مطروح'),
  ('north-sinai', 'North Sinai', 'شمال سيناء'),
  ('south-sinai', 'South Sinai', 'جنوب سيناء');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  phone text,
  whatsapp text,
  city text references public.cities (slug),
  role public.user_role not null default 'user',
  created_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  name text not null check (length(name) between 2 and 80),
  city text references public.cities (slug),
  owner_id uuid references public.profiles (id) on delete set null,
  status public.store_status not null default 'claimed',
  source public.store_source not null default 'self',
  facebook_url text,
  created_by uuid references public.profiles (id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint claimed_has_owner check (status = 'unclaimed' or owner_id is not null)
);
create index stores_owner_idx on public.stores (owner_id);

create table public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 300),
  author text,
  isbn text check (isbn is null or isbn ~ '^[0-9]{9}[0-9X]$|^[0-9]{13}$'),
  language text check (language in ('ar', 'en', 'other')),
  cover_url text,
  title_norm text generated always as (public.norm_text(title)) stored,
  author_norm text generated always as (public.norm_text(author)) stored,
  merged_into uuid references public.books (id),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index books_isbn_idx on public.books (isbn) where isbn is not null and merged_into is null;
create index books_title_trgm_idx on public.books using gin (title_norm extensions.gin_trgm_ops);
create index books_author_trgm_idx on public.books using gin (author_norm extensions.gin_trgm_ops);

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  book_id uuid not null references public.books (id),
  price_egp integer not null check (price_egp between 0 and 100000),
  condition public.book_condition not null,
  notes text check (length(notes) <= 1000),
  city text references public.cities (slug),
  status public.listing_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index listings_book_active_idx on public.listings (book_id, price_egp) where status = 'active';
create index listings_store_idx on public.listings (store_id);
create index listings_created_idx on public.listings (created_at desc) where status = 'active';

create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  path text not null,
  position smallint not null default 0 check (position between 0 and 4),
  created_at timestamptz not null default now(),
  unique (listing_id, position)
);

create table public.book_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings (id) on delete set null,
  book_id uuid references public.books (id),
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  message text check (length(message) <= 500),
  status public.request_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint request_target check (listing_id is not null or book_id is not null)
);
create index book_requests_listing_idx on public.book_requests (listing_id);
create index book_requests_buyer_idx on public.book_requests (buyer_id);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores (id) on delete cascade,
  request_id uuid not null unique references public.book_requests (id) on delete cascade,
  rater_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  comment text check (length(comment) <= 500),
  created_at timestamptz not null default now()
);
create index ratings_store_idx on public.ratings (store_id);

create view public.store_stats
with (security_invoker = true) as
select
  s.id as store_id,
  count(r.id)::int as rating_count,
  round(avg(r.stars)::numeric, 2) as rating_avg,
  (select count(*)::int from public.listings l where l.store_id = s.id and l.status = 'active') as active_listings
from public.stores s
left join public.ratings r on r.store_id = s.id
group by s.id;

-- ---------------------------------------------------------------------------
-- Helpers and triggers
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  )
$$;

-- True for admins and for trusted server-side roles (service_role, the SQL
-- editor), which run without an end-user JWT.
create or replace function public.is_privileged()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user not in ('anon', 'authenticated') or public.is_admin()
$$;

create or replace function public.owns_store(p_store_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.stores s where s.id = p_store_id and s.owner_id = auth.uid()
  )
$$;

-- Create a profile row for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger listings_touch before update on public.listings
  for each row execute function public.touch_updated_at();
create trigger book_requests_touch before update on public.book_requests
  for each row execute function public.touch_updated_at();

-- Non-admins may not change who owns a store, its claim status or source.
create or replace function public.guard_store_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_privileged() and (
    new.owner_id is distinct from old.owner_id
    or new.status is distinct from old.status
    or new.source is distinct from old.source
  ) then
    raise exception 'only admins can change store ownership';
  end if;
  return new;
end;
$$;

create trigger stores_guard before update on public.stores
  for each row execute function public.guard_store_update();

-- Non-admins may not promote themselves to admin.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role and not public.is_privileged() then
    raise exception 'only admins can change roles';
  end if;
  return new;
end;
$$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Request status transitions: the buyer may cancel; the store owner may
-- accept, decline or complete. Other columns are fixed after creation.
create or replace function public.guard_request_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_is_seller boolean;
begin
  if public.is_privileged() then
    return new;
  end if;
  if new.buyer_id <> old.buyer_id or new.listing_id is distinct from old.listing_id
     or new.book_id is distinct from old.book_id or new.message is distinct from old.message then
    raise exception 'request details cannot be changed';
  end if;
  select exists (
    select 1 from public.listings l join public.stores s on s.id = l.store_id
    where l.id = old.listing_id and s.owner_id = auth.uid()
  ) into v_is_seller;
  if v_is_seller and new.status in ('accepted', 'declined', 'completed') then
    return new;
  end if;
  if old.buyer_id = auth.uid() and new.status = 'cancelled' then
    return new;
  end if;
  raise exception 'not allowed to set request status to %', new.status;
end;
$$;

create trigger book_requests_guard before update on public.book_requests
  for each row execute function public.guard_request_update();

-- A seller's store is created on demand the first time they list a book.
create or replace function public.my_store()
returns public.stores
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store public.stores;
  v_profile public.profiles;
  v_base text;
  v_slug text;
  v_n int := 0;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  select * into v_store from public.stores where owner_id = auth.uid() order by created_at limit 1;
  if found then
    return v_store;
  end if;
  select * into v_profile from public.profiles where id = auth.uid();
  v_base := coalesce(nullif(regexp_replace(lower(public.immutable_unaccent(coalesce(v_profile.display_name, ''))), '[^a-z0-9]+', '-', 'g'), '-'), 'store');
  v_base := left(btrim(v_base, '-'), 40);
  if length(v_base) < 3 then
    v_base := 'store';
  end if;
  v_slug := v_base;
  while exists (select 1 from public.stores where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  insert into public.stores (slug, name, city, owner_id, status, source, created_by, claimed_at)
  values (v_slug, coalesce(nullif(v_profile.display_name, ''), 'My bookshelf'), v_profile.city,
          auth.uid(), 'claimed', 'self', auth.uid(), now())
  returning * into v_store;
  return v_store;
end;
$$;

-- ---------------------------------------------------------------------------
-- Search
-- ---------------------------------------------------------------------------

-- Find catalogue books by fuzzy title/author or exact ISBN. Used both by the
-- search page and by the "is it one of these?" step when listing a book.
create or replace function public.match_books(q text, max_results int default 10)
returns table (
  id uuid,
  title text,
  author text,
  isbn text,
  cover_url text,
  score real
)
language sql
stable
set search_path = ''
set pg_trgm.word_similarity_threshold = '0.4'
as $$
  with input as (
    select public.norm_text(q) as nq,
           regexp_replace(upper(coalesce(q, '')), '[^0-9X]', '', 'g') as isbn_q
  )
  select b.id, b.title, b.author, b.isbn, b.cover_url,
         greatest(
           case when b.isbn is not null and b.isbn = i.isbn_q then 1.0 else 0 end,
           extensions.word_similarity(i.nq, b.title_norm),
           coalesce(extensions.word_similarity(i.nq, b.author_norm), 0) * 0.8
         )::real as score
  from public.books b, input i
  where b.merged_into is null
    and i.nq is not null
    and (
      (length(i.isbn_q) in (10, 13) and b.isbn = i.isbn_q)
      or i.nq operator(extensions.<%) b.title_norm
      or i.nq operator(extensions.<%) b.author_norm
    )
  order by score desc, b.created_at
  limit greatest(1, least(max_results, 50))
$$;

-- Active listings for a search query with filters. An empty query returns the
-- newest listings.
create or replace function public.search_listings(
  q text default null,
  p_city text default null,
  p_condition public.book_condition default null,
  p_min_price int default null,
  p_max_price int default null,
  p_sort text default 'relevance',
  p_limit int default 24,
  p_offset int default 0
)
returns table (
  listing_id uuid,
  book_id uuid,
  title text,
  author text,
  price_egp int,
  condition public.book_condition,
  city text,
  created_at timestamptz,
  store_id uuid,
  store_name text,
  store_slug text,
  photo_path text,
  score real
)
language sql
stable
set search_path = ''
as $$
  with matched as (
    select m.id, m.score from public.match_books(q, 200) m
    where public.norm_text(q) is not null
  )
  select l.id, b.id, b.title, b.author, l.price_egp, l.condition, l.city, l.created_at,
         s.id, s.name, s.slug,
         (select p.path from public.listing_photos p where p.listing_id = l.id order by p.position limit 1),
         coalesce(m.score, 0)::real
  from public.listings l
  join public.books b on b.id = l.book_id
  join public.stores s on s.id = l.store_id
  left join matched m on m.id = b.id
  where l.status = 'active'
    and (public.norm_text(q) is null or m.id is not null)
    and (p_city is null or l.city = p_city)
    and (p_condition is null or l.condition = p_condition)
    and (p_min_price is null or l.price_egp >= p_min_price)
    and (p_max_price is null or l.price_egp <= p_max_price)
  order by
    case when p_sort = 'cheapest' then l.price_egp end asc,
    case when p_sort = 'newest' then l.created_at end desc,
    coalesce(m.score, 0) desc,
    l.created_at desc
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0)
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.cities enable row level security;
alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.books enable row level security;
alter table public.listings enable row level security;
alter table public.listing_photos enable row level security;
alter table public.book_requests enable row level security;
alter table public.ratings enable row level security;

-- cities
create policy "cities are public" on public.cities for select using (true);

-- profiles: only the person (or an admin) reads the full row, which holds
-- phone numbers. Public display names are exposed via public_profiles.
create policy "read own profile" on public.profiles for select
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "update own profile" on public.profiles for update
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

create view public.public_profiles as
  select id, display_name, city from public.profiles;
grant select on public.public_profiles to anon, authenticated;

-- stores
create policy "stores are public" on public.stores for select using (true);
create policy "admins create stores" on public.stores for insert
  with check ((select public.is_admin()));
create policy "owners and admins update stores" on public.stores for update
  using (owner_id = (select auth.uid()) or (select public.is_admin()))
  with check (owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "admins delete stores" on public.stores for delete
  using ((select public.is_admin()));

-- books: anyone signed in can add a catalogue entry; only admins edit/merge.
create policy "books are public" on public.books for select using (true);
create policy "signed-in users add books" on public.books for insert to authenticated
  with check (created_by = (select auth.uid()) and merged_into is null);
create policy "admins update books" on public.books for update
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- listings
create policy "listings are public" on public.listings for select
  using (status <> 'removed' or public.owns_store(store_id) or (select public.is_admin()));
create policy "owners create listings" on public.listings for insert
  with check (public.owns_store(store_id) or (select public.is_admin()));
create policy "owners update listings" on public.listings for update
  using (public.owns_store(store_id) or (select public.is_admin()))
  with check (public.owns_store(store_id) or (select public.is_admin()));
create policy "owners delete listings" on public.listings for delete
  using (public.owns_store(store_id) or (select public.is_admin()));

-- listing photos
create policy "photos are public" on public.listing_photos for select using (true);
create policy "owners manage photos" on public.listing_photos for all
  using (exists (select 1 from public.listings l where l.id = listing_id
                 and (public.owns_store(l.store_id) or (select public.is_admin()))))
  with check (exists (select 1 from public.listings l where l.id = listing_id
                      and (public.owns_store(l.store_id) or (select public.is_admin()))));

-- book requests: the buyer and the store owner can see them.
create policy "buyer and seller read requests" on public.book_requests for select
  using (
    buyer_id = (select auth.uid())
    or (select public.is_admin())
    or exists (select 1 from public.listings l where l.id = listing_id and public.owns_store(l.store_id))
  );
create policy "buyers create requests" on public.book_requests for insert to authenticated
  with check (buyer_id = (select auth.uid()) and status = 'pending');
create policy "buyer and seller update requests" on public.book_requests for update
  using (
    buyer_id = (select auth.uid())
    or (select public.is_admin())
    or exists (select 1 from public.listings l where l.id = listing_id and public.owns_store(l.store_id))
  );

-- ratings: public; one per completed request, by its buyer.
create policy "ratings are public" on public.ratings for select using (true);
create policy "buyers rate completed requests" on public.ratings for insert to authenticated
  with check (
    rater_id = (select auth.uid())
    and exists (
      select 1 from public.book_requests r
      join public.listings l on l.id = r.listing_id
      where r.id = request_id
        and r.buyer_id = (select auth.uid())
        and r.status = 'completed'
        and l.store_id = ratings.store_id
    )
  );

-- Contact details are revealed only to the other side of an accepted request.
create or replace function public.request_contact(p_request_id uuid)
returns table (display_name text, phone text, whatsapp text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.display_name, p.phone, p.whatsapp
  from public.book_requests r
  join public.listings l on l.id = r.listing_id
  join public.stores s on s.id = l.store_id
  join public.profiles p on p.id = case when r.buyer_id = auth.uid() then s.owner_id else r.buyer_id end
  where r.id = p_request_id
    and r.status in ('accepted', 'completed')
    and (r.buyer_id = auth.uid() or s.owner_id = auth.uid())
$$;

-- ---------------------------------------------------------------------------
-- Storage: listing photos
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Files live at <user id>/<listing id>/<n>.jpg
create policy "users upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users update own photos" on storage.objects for update to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- Grants for RPCs
-- ---------------------------------------------------------------------------

revoke execute on function public.my_store() from public, anon;
revoke execute on function public.request_contact(uuid) from public, anon;
grant execute on function public.my_store() to authenticated;
grant execute on function public.request_contact(uuid) to authenticated;
