# My Bookshelf · رف كتبي

A mobile-first marketplace for used books in Egypt. Sellers list books, buyers
search with typo-tolerant Arabic and English matching, request a book, and rate
the seller after the exchange.

**Stack:** Next.js 16 (App Router) on Cloudflare Workers via OpenNext, and
Supabase for Postgres, auth and photo storage.

## Phase 1 features

- Sign in with an email link or Google (Supabase Auth)
- List a book: title matching against the shared catalogue, condition, price in
  EGP, governorate, notes, up to 5 photos (resized in the browser)
- Search with fuzzy matching (`pg_trgm` plus Arabic normalization), filters for
  governorate, condition and price, sorted by relevance, price or date
- Listing and store pages, Arabic (RTL, default) and English
- "I want this book" requests: the seller accepts, declines or completes; the
  WhatsApp number is revealed only after acceptance
- One rating per completed request

Stores can exist **unclaimed** (`owner_id` null, `source = 'facebook'`) so the
admin-built stores and claim-your-store flow can be added without schema changes.

## Adding a store from a Facebook post

`public.add_facebook_listing(...)` turns one post into an unclaimed store with a
listing. It reuses the store when the seller's Facebook id is known, and the
book when the title and author match. Leave price and condition null when the
post doesn't give them. Put the cover in `public/covers/` and pass its path as
`/covers/<name>.jpg`. The Messenger link lives in `store_contacts` and is
public, so buyers can message the seller without signing in. Don't put seller details in this repo.

## Project layout

| Path | What it holds |
| --- | --- |
| `supabase/migrations/` | Schema, search functions, row-level security, storage bucket |
| `supabase/tests/` | Plain-Postgres smoke test for search and security rules |
| `src/app/` | Pages: `/`, `/search`, `/listings/[id]`, `/stores/[slug]`, `/sell`, `/requests`, `/me`, `/login` |
| `src/app/actions/` | Server actions (requests, ratings, profile, listing status) |
| `src/lib/supabase/` | Supabase clients for server and browser |
| `src/lib/i18n.ts` | Arabic and English strings |
| `src/proxy.ts` | Refreshes the Supabase session cookie on each request |

## Local development

```bash
npm install
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm run dev
```

## Database

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npm run db:push              # applies supabase/migrations
```

In the Supabase dashboard, under Authentication > URL Configuration, add the
site URL and `https://<your-domain>/auth/callback` as a redirect URL. Enable the
Google provider if you want Google sign-in.

To make yourself an admin, run in the SQL editor:

```sql
update public.profiles set role = 'admin' where id = '<your auth user id>';
```

### Testing the database

The smoke test runs on any Postgres 15+ with the `pg_trgm` and `unaccent`
extensions, no Docker needed:

```bash
createdb bookshelf_test
psql -d bookshelf_test -f supabase/tests/local-stubs.sql
for f in supabase/migrations/*.sql; do psql -d bookshelf_test -f "$f"; done
psql -d bookshelf_test -f supabase/tests/smoke.sql
```

Every line marked `NOTICE: ok blocked` is a security rule doing its job; a
`BAD` notice is a failure.

## Deploying to Cloudflare

```bash
npx wrangler login
npm run deploy
```

Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and
`NEXT_PUBLIC_SITE_URL` as build-time environment variables (and in `.dev.vars`
for `npm run preview`).
