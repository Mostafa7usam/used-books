-- Stores built from Facebook group posts, before the seller has claimed them.

-- Posts often give no price or condition. Null means "ask the seller".
alter table public.listings alter column price_egp drop not null;
alter table public.listings alter column condition drop not null;

-- How to reach the seller. Kept out of public.stores, which anyone can read.
create table public.store_contacts (
  store_id uuid primary key references public.stores (id) on delete cascade,
  facebook_user_id text not null unique check (facebook_user_id ~ '^[0-9]{5,20}$'),
  messenger_url text generated always as ('https://m.me/' || facebook_user_id) stored,
  source_url text check (source_url ~ '^https://(www\.|m\.)?facebook\.com/'),
  created_at timestamptz not null default now()
);
alter table public.store_contacts enable row level security;
revoke all on public.store_contacts from anon, authenticated;
grant select on public.store_contacts to authenticated;
create policy "owners and admins read contacts" on public.store_contacts for select to authenticated
  using (public.owns_store(store_id) or (select public.is_admin()));

-- Turn one Facebook post into a listing. A seller already known by Facebook id
-- keeps their store, and a book already in the catalogue is reused.
-- Callable only from the SQL editor and trusted server-side roles.
create or replace function public.add_facebook_listing(
  p_seller_name text,
  p_facebook_user_id text,
  p_source_url text,
  p_title text,
  p_author text,
  p_language text,
  p_notes text default null,
  p_cover_path text default null,
  p_price_egp int default null,
  p_condition public.book_condition default null,
  p_city text default null,
  p_status public.listing_status default 'active'
)
returns table (store_slug text, listing_id uuid)
language plpgsql
set search_path = ''
as $$
declare
  v_store_id uuid;
  v_slug text;
  v_base text;
  v_n int := 0;
  v_book_id uuid;
  v_listing_id uuid;
begin
  select s.id, s.slug into v_store_id, v_slug
  from public.store_contacts c join public.stores s on s.id = c.store_id
  where c.facebook_user_id = p_facebook_user_id;

  if v_store_id is null then
    v_base := btrim(left(btrim(regexp_replace(
      lower(public.immutable_unaccent(p_seller_name)), '[^a-z0-9]+', '-', 'g'), '-'), 40), '-');
    if length(v_base) < 3 then
      v_base := 'store';
    end if;
    v_slug := v_base;
    while exists (select 1 from public.stores s where s.slug = v_slug) loop
      v_n := v_n + 1;
      v_slug := v_base || '-' || v_n;
    end loop;
    insert into public.stores (slug, name, city, status, source)
    values (v_slug, p_seller_name, p_city, 'unclaimed', 'facebook')
    returning id into v_store_id;
    insert into public.store_contacts (store_id, facebook_user_id, source_url)
    values (v_store_id, p_facebook_user_id, p_source_url);
  end if;

  select b.id into v_book_id from public.books b
  where b.merged_into is null
    and b.title_norm = public.norm_text(p_title)
    and b.author_norm is not distinct from public.norm_text(p_author)
  order by b.created_at limit 1;
  if v_book_id is null then
    insert into public.books (title, author, language)
    values (p_title, p_author, p_language) returning id into v_book_id;
  end if;

  insert into public.listings (store_id, book_id, price_egp, condition, notes, city, status)
  values (v_store_id, v_book_id, p_price_egp, p_condition, p_notes, p_city, p_status)
  returning id into v_listing_id;
  if p_cover_path is not null then
    insert into public.listing_photos (listing_id, path) values (v_listing_id, p_cover_path);
  end if;

  return query select v_slug, v_listing_id;
end;
$$;
revoke execute on function public.add_facebook_listing(
  text, text, text, text, text, text, text, text, int, public.book_condition, text, public.listing_status
) from public, anon, authenticated;
