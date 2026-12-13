import Link from "next/link";
import { redirect } from "next/navigation";
import { rateStore, setRequestStatus } from "@/app/actions/requests";
import { translator, type Lang } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "My requests" };

type Req = {
  id: string;
  status: "pending" | "accepted" | "declined" | "completed" | "cancelled";
  message: string | null;
  created_at: string;
  buyer_id: string;
  listings: { id: string; store_id: string; books: { title: string }; stores: { name: string; owner_id: string | null } } | null;
  ratings: { id: string }[];
};

export default async function RequestsPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/requests");
  const lang = await getLang();
  const tr = translator(lang);

  const { data } = await supabase
    .from("book_requests")
    .select("id, status, message, created_at, buyer_id, listings(id, store_id, books(title), stores(name, owner_id)), ratings(id)")
    .order("created_at", { ascending: false })
    .limit(100);
  const all = (data ?? []) as unknown as Req[];
  const mine = all.filter((r) => r.buyer_id === user.id);
  const incoming = all.filter((r) => r.buyer_id !== user.id && r.listings?.stores.owner_id === user.id);

  const contacts = new Map<string, { display_name: string; phone: string | null; whatsapp: string | null }>();
  await Promise.all(
    all
      .filter((r) => r.status === "accepted" || r.status === "completed")
      .map(async (r) => {
        const { data } = await supabase.rpc("request_contact", { p_request_id: r.id });
        if (data?.[0]) contacts.set(r.id, data[0]);
      }),
  );

  return (
    <div className="space-y-8">
      <Section title={tr("asSeller")} lang={lang}>
        {incoming.map((r) => (
          <Item key={r.id} r={r} lang={lang} contact={contacts.get(r.id)}>
            {r.status === "pending" && (
              <>
                <form action={setRequestStatus.bind(null, r.id, "accepted")}>
                  <button className="btn px-3 py-1.5">{tr("accept")}</button>
                </form>
                <form action={setRequestStatus.bind(null, r.id, "declined")}>
                  <button className="btn-ghost px-3 py-1.5">{tr("decline")}</button>
                </form>
              </>
            )}
            {r.status === "accepted" && (
              <form action={setRequestStatus.bind(null, r.id, "completed")}>
                <button className="btn px-3 py-1.5">{tr("complete")}</button>
              </form>
            )}
          </Item>
        ))}
      </Section>
      <Section title={tr("asBuyer")} lang={lang}>
        {mine.map((r) => (
          <Item key={r.id} r={r} lang={lang} contact={contacts.get(r.id)}>
            {(r.status === "pending" || r.status === "accepted") && (
              <form action={setRequestStatus.bind(null, r.id, "cancelled")}>
                <button className="btn-ghost px-3 py-1.5">{tr("cancel")}</button>
              </form>
            )}
            {r.status === "completed" && r.listings && r.ratings.length === 0 && (
              <form action={rateStore.bind(null, r.id, r.listings.store_id)} className="flex flex-wrap items-center gap-2">
                <select name="stars" defaultValue="5" className="input w-auto py-1.5" aria-label={tr("rate")}>
                  {[5, 4, 3, 2, 1].map((s) => (
                    <option key={s} value={s}>
                      {"★".repeat(s)}
                    </option>
                  ))}
                </select>
                <input name="comment" maxLength={500} className="input w-48 py-1.5" dir="auto" />
                <button className="btn px-3 py-1.5">{tr("rate")}</button>
              </form>
            )}
            {r.ratings.length > 0 && <span className="text-sm text-green-800">{tr("rated")}</span>}
          </Item>
        ))}
      </Section>
    </div>
  );
}

function Section({ title, lang, children }: { title: string; lang: Lang; children: React.ReactNode[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold">{title}</h2>
      {children.length === 0 ? (
        <p className="text-foreground/60">{translator(lang)("nothingYet")}</p>
      ) : (
        <ul className="space-y-2">{children}</ul>
      )}
    </section>
  );
}

function Item({
  r,
  lang,
  contact,
  children,
}: {
  r: Req;
  lang: Lang;
  contact?: { display_name: string; phone: string | null; whatsapp: string | null };
  children: React.ReactNode;
}) {
  const tr = translator(lang);
  const wa = contact?.whatsapp ?? contact?.phone;
  const waLink = wa ? `https://wa.me/${wa.replace(/[^0-9]/g, "").replace(/^0/, "20")}` : null;
  return (
    <li className="space-y-2 rounded-lg border border-line bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        {r.listings ? (
          <Link href={`/listings/${r.listings.id}`} className="font-semibold" dir="auto">
            {r.listings.books.title}
          </Link>
        ) : (
          <span />
        )}
        <span className="shrink-0 rounded bg-brand-soft px-2 py-0.5 text-xs">{tr(`status_${r.status}`)}</span>
      </div>
      {r.listings && <p className="text-sm text-foreground/60">{r.listings.stores.name}</p>}
      {r.message && (
        <p className="text-sm" dir="auto">
          “{r.message}”
        </p>
      )}
      {contact && (
        <p className="text-sm">
          {tr("contact")}: {contact.display_name}
          {waLink && (
            <>
              {" · "}
              <a href={waLink} className="font-semibold text-green-700" dir="ltr">
                WhatsApp {wa}
              </a>
            </>
          )}
        </p>
      )}
      <div className="flex flex-wrap gap-2">{children}</div>
    </li>
  );
}
