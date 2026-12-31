import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingGrid } from "@/components/listing-grid";
import { cityName, type ListingCard } from "@/lib/constants";
import { translator } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: PageProps<"/stores/[slug]">): Promise<Metadata> {
  const supabase = await createClient();
  const { data } = await supabase.from("stores").select("name, status").eq("slug", (await params).slug).maybeSingle();
  if (!data) return {};
  // An unclaimed store names someone who has not agreed to it yet: keep it out of search engines.
  return { title: data.name, robots: data.status === "unclaimed" ? { index: false } : undefined };
}

export default async function StorePage({ params }: PageProps<"/stores/[slug]">) {
  const { slug } = await params;
  const lang = await getLang();
  const tr = translator(lang);
  const supabase = await createClient();
  const { data: store } = await supabase
    .from("stores")
    .select("id, name, city, status, source")
    .eq("slug", slug)
    .maybeSingle();
  if (!store) notFound();

  const [{ data: stats }, { data: listings }, { data: ratings }, { data: contact }] = await Promise.all([
    supabase.from("store_stats").select("rating_avg, rating_count, active_listings").eq("store_id", store.id).maybeSingle(),
    supabase
      .from("listings")
      .select("id, price_egp, condition, city, created_at, books(id, title, author), listing_photos(path, position)")
      .eq("store_id", store.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("ratings")
      .select("id, stars, comment, created_at")
      .eq("store_id", store.id)
      .order("created_at", { ascending: false })
      .limit(20),
    // Row-level security returns this only to admins and the store's owner.
    supabase.from("store_contacts").select("messenger_url, source_url").eq("store_id", store.id).maybeSingle(),
  ]);

  type Row = {
    id: string;
    price_egp: number | null;
    condition: ListingCard["condition"];
    city: string | null;
    created_at: string;
    books: { id: string; title: string; author: string | null };
    listing_photos: { path: string; position: number }[];
  };
  const items: ListingCard[] = ((listings ?? []) as unknown as Row[]).map((l) => ({
    listing_id: l.id,
    book_id: l.books.id,
    title: l.books.title,
    author: l.books.author,
    price_egp: l.price_egp,
    condition: l.condition,
    city: l.city,
    created_at: l.created_at,
    store_id: store.id,
    store_name: store.name,
    store_slug: slug,
    photo_path: [...l.listing_photos].sort((a, b) => a.position - b.position)[0]?.path ?? null,
    score: 0,
  }));

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-brand-soft p-5">
        <h1 className="text-2xl font-bold">{store.name}</h1>
        <p className="text-sm text-foreground/70">
          {store.city && `${cityName(store.city, lang)} · `}
          {stats?.active_listings ?? 0} {tr("activeListings")}
        </p>
        <p className="mt-1 font-semibold">
          {stats?.rating_count ? `★ ${stats.rating_avg} (${stats.rating_count})` : tr("noRatings")}
        </p>
        {store.status === "unclaimed" && <p className="mt-2 text-sm">{tr(store.source === "facebook" ? "fromFacebook" : "unclaimedStore")}</p>}
        {contact && (
          <p className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-brand">
            <a href={contact.messenger_url}>{tr("openMessenger")}</a>
            {contact.source_url && <a href={contact.source_url}>{tr("sellerPost")}</a>}
          </p>
        )}
      </header>
      <ListingGrid lang={lang} items={items} />
      {ratings && ratings.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-bold">{tr("rating")}</h2>
          <ul className="space-y-2">
            {ratings.map((r) => (
              <li key={r.id} className="rounded-lg border border-line bg-white p-3 text-sm">
                <span className="text-brand">{"★".repeat(r.stars)}</span>
                {r.comment && (
                  <p className="mt-1" dir="auto">
                    {r.comment}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
