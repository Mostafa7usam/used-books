import type { Metadata } from "next";
import { ListingGrid } from "@/components/listing-grid";
import { SearchBox } from "@/components/search-box";
import { CITIES, CONDITIONS, type ListingCard } from "@/lib/constants";
import { translator } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { createClient } from "@/lib/supabase/server";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const num = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const q = one((await searchParams).q);
  return { title: q ? `${q}` : "Search" };
}

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = (await searchParams) as SP;
  const lang = await getLang();
  const tr = translator(lang);

  const q = one(sp.q);
  const city = CITIES.some((c) => c.slug === one(sp.city)) ? one(sp.city) : undefined;
  const condition = CONDITIONS.find((c) => c === one(sp.condition));
  const min = num(one(sp.min));
  const max = num(one(sp.max));
  const sort = ["cheapest", "newest"].includes(one(sp.sort) ?? "") ? one(sp.sort)! : "relevance";

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_listings", {
    q: q ?? null,
    p_city: city ?? null,
    p_condition: condition ?? null,
    p_min_price: min ?? null,
    p_max_price: max ?? null,
    p_sort: sort,
    p_limit: 48,
  });
  if (error) throw new Error(error.message);
  const items = (data ?? []) as ListingCard[];

  return (
    <div className="space-y-4">
      <SearchBox lang={lang} defaultValue={q} />
      <form action="/search" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {q && <input type="hidden" name="q" value={q} />}
        <select name="city" defaultValue={city ?? ""} className="input">
          <option value="">{tr("allCities")}</option>
          {CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c[lang]}
            </option>
          ))}
        </select>
        <select name="condition" defaultValue={condition ?? ""} className="input">
          <option value="">{tr("anyCondition")}</option>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {tr(`cond_${c}`)}
            </option>
          ))}
        </select>
        <input name="min" inputMode="numeric" placeholder={tr("minPrice")} defaultValue={min} className="input" />
        <input name="max" inputMode="numeric" placeholder={tr("maxPrice")} defaultValue={max} className="input" />
        <div className="col-span-2 flex gap-2 sm:col-span-1">
          <select name="sort" defaultValue={sort} className="input">
            <option value="relevance">{tr("sortRelevance")}</option>
            <option value="cheapest">{tr("sortCheapest")}</option>
            <option value="newest">{tr("sortNewest")}</option>
          </select>
          <button className="btn-ghost shrink-0">✓</button>
        </div>
      </form>
      <p className="text-sm text-foreground/60">
        {items.length} {tr("results")}
      </p>
      <ListingGrid lang={lang} items={items} />
    </div>
  );
}
