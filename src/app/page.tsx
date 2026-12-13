import { ListingGrid } from "@/components/listing-grid";
import { SearchBox } from "@/components/search-box";
import type { ListingCard } from "@/lib/constants";
import { translator } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const lang = await getLang();
  const tr = translator(lang);
  const supabase = await createClient();
  const { data } = await supabase.rpc("search_listings", { p_sort: "newest", p_limit: 24 });

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-2xl bg-brand-soft px-4 py-8 text-center sm:py-12">
        <h1 className="text-2xl font-bold sm:text-3xl">{tr("tagline")}</h1>
        <div className="mx-auto max-w-xl">
          <SearchBox lang={lang} />
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{tr("newest")}</h2>
        <ListingGrid lang={lang} items={(data ?? []) as ListingCard[]} />
      </section>
    </div>
  );
}
