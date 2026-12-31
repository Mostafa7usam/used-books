import Link from "next/link";
import { cityName, type ListingCard } from "@/lib/constants";
import { formatPrice, translator, type Lang } from "@/lib/i18n";
import { photoUrl } from "@/lib/supabase/env";

export function ListingGrid({ lang, items }: { lang: Lang; items: ListingCard[] }) {
  const tr = translator(lang);
  if (items.length === 0) {
    return <p className="py-10 text-center text-foreground/60">{tr("noResults")}</p>;
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => {
        const src = photoUrl(item.photo_path);
        return (
          <li key={item.listing_id}>
            <Link
              href={`/listings/${item.listing_id}`}
              className="block overflow-hidden rounded-xl border border-line bg-white"
            >
              <div className="aspect-[3/4] bg-brand-soft">
                {src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={src} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center p-3 text-center text-sm font-semibold text-brand">
                    {item.title}
                  </div>
                )}
              </div>
              <div className="space-y-0.5 p-2.5">
                <p className="line-clamp-2 text-sm font-semibold leading-snug" dir="auto">
                  {item.title}
                </p>
                {item.author && (
                  <p className="truncate text-xs text-foreground/60" dir="auto">
                    {item.author}
                  </p>
                )}
                <p className="pt-1 font-bold text-brand">{formatPrice(lang, item.price_egp)}</p>
                <p className="text-xs text-foreground/60">
                  {[item.condition && tr(`cond_${item.condition}`), cityName(item.city, lang)].filter(Boolean).join(" · ")}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
