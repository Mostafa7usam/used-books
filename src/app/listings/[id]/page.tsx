import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requestBook, setListingStatus } from "@/app/actions/listings";
import { cityName, type Condition } from "@/lib/constants";
import { formatPrice, translator } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { photoUrl } from "@/lib/supabase/env";
import { createClient, getUser } from "@/lib/supabase/server";

const UUID = /^[0-9a-f-]{36}$/i;

async function load(id: string) {
  if (!UUID.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select(
      "id, price_egp, condition, notes, city, status, created_at, books(id, title, author, isbn), stores(id, slug, name, status, owner_id), listing_photos(path, position)",
    )
    .eq("id", id)
    .maybeSingle();
  return data as unknown as {
    id: string;
    price_egp: number | null;
    condition: Condition | null;
    notes: string | null;
    city: string | null;
    status: string;
    books: { id: string; title: string; author: string | null; isbn: string | null };
    stores: { id: string; slug: string; name: string; status: string; owner_id: string | null };
    listing_photos: { path: string; position: number }[];
  } | null;
}

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
  const listing = await load((await params).id);
  if (!listing) return {};
  return {
    title: listing.books.title,
    description: [listing.books.author, listing.price_egp !== null && `${listing.price_egp} EGP`].filter(Boolean).join(" · "),
    // The page names a seller who has not agreed to it yet: keep it out of search engines.
    robots: listing.stores.status === "unclaimed" ? { index: false } : undefined,
  };
}

export default async function ListingPage({ params, searchParams }: PageProps<"/listings/[id]">) {
  const { id } = await params;
  const requested = (await searchParams).requested === "1";
  const lang = await getLang();
  const tr = translator(lang);
  const listing = await load(id);
  if (!listing) notFound();

  const { supabase, user } = await getUser();
  const isOwner = !!user && listing.stores.owner_id === user.id;
  const [{ data: stats }, { data: contact }] = await Promise.all([
    supabase.from("store_stats").select("rating_avg, rating_count").eq("store_id", listing.stores.id).maybeSingle(),
    supabase.from("store_contacts").select("messenger_url").eq("store_id", listing.stores.id).maybeSingle(),
  ]);
  const photos = [...listing.listing_photos].sort((a, b) => a.position - b.position);

  return (
    <article className="grid gap-6 md:grid-cols-2">
      <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto">
        {photos.length === 0 && (
          <div className="flex aspect-[3/4] w-full items-center justify-center rounded-xl bg-brand-soft p-6 text-center text-xl font-bold text-brand">
            {listing.books.title}
          </div>
        )}
        {photos.map((p) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={p.path}
            src={photoUrl(p.path)!}
            alt={listing.books.title}
            className="aspect-[3/4] w-full shrink-0 snap-center rounded-xl object-cover"
          />
        ))}
      </div>

      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold" dir="auto">
            {listing.books.title}
          </h1>
          {listing.books.author && (
            <p className="text-foreground/70" dir="auto">
              {tr("by")} {listing.books.author}
            </p>
          )}
        </div>
        <p className="text-2xl font-bold text-brand">{formatPrice(lang, listing.price_egp)}</p>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          {listing.condition && (
            <>
              <dt className="text-foreground/60">{tr("condition")}</dt>
              <dd>{tr(`cond_${listing.condition}`)}</dd>
            </>
          )}
          {listing.city && (
            <>
              <dt className="text-foreground/60">{tr("city")}</dt>
              <dd>{cityName(listing.city, lang)}</dd>
            </>
          )}
          {listing.books.isbn && (
            <>
              <dt className="text-foreground/60">ISBN</dt>
              <dd>{listing.books.isbn}</dd>
            </>
          )}
        </dl>
        {listing.notes && (
          <p className="whitespace-pre-line rounded-lg bg-white p-3 text-sm" dir="auto">
            {listing.notes}
          </p>
        )}

        <Link href={`/stores/${listing.stores.slug}`} className="block rounded-lg border border-line bg-white p-3">
          <span className="text-sm text-foreground/60">{tr("soldBy")}</span>
          <span className="block font-semibold">{listing.stores.name}</span>
          <span className="text-sm">
            {stats?.rating_count ? `★ ${stats.rating_avg} (${stats.rating_count})` : tr("noRatings")}
          </span>
        </Link>

        {isOwner ? (
          <div className="space-y-2 rounded-lg border border-line p-3">
            <p className="font-semibold">{tr("ownListing")}</p>
            <div className="flex gap-2">
              <form action={setListingStatus.bind(null, listing.id, "sold")}>
                <button className="btn">{tr("markSold")}</button>
              </form>
              <form action={setListingStatus.bind(null, listing.id, "removed")}>
                <button className="btn-ghost">{tr("removeListing")}</button>
              </form>
            </div>
          </div>
        ) : requested ? (
          <p className="rounded-lg bg-green-50 p-3 font-semibold text-green-800">{tr("requestSent")}</p>
        ) : listing.status === "active" ? (
          contact ? (
            <a href={contact.messenger_url} target="_blank" rel="noopener nofollow" className="btn w-full">
              {tr("openMessenger")}
            </a>
          ) : user ? (
            <form action={requestBook.bind(null, listing.id)} className="space-y-2">
              {listing.stores.status === "unclaimed" && (
                <p className="text-sm text-foreground/70">{tr("unclaimedStore")}</p>
              )}
              <textarea name="message" rows={2} maxLength={500} placeholder={tr("messageToSeller")} className="input" />
              <button className="btn w-full">{tr("wantThis")}</button>
            </form>
          ) : (
            <Link href={`/login?next=/listings/${listing.id}`} className="btn w-full">
              {tr("signInToRequest")}
            </Link>
          )
        ) : (
          <p className="font-semibold text-foreground/60">{tr(listing.status === "sold" ? "markSold" : "removeListing")}</p>
        )}
      </div>
    </article>
  );
}
