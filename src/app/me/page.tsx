import Link from "next/link";
import { redirect } from "next/navigation";
import { saveProfile } from "@/app/actions/profile";
import { CITIES } from "@/lib/constants";
import { translator } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getUser } from "@/lib/supabase/server";

export const metadata = { title: "My details" };

export default async function MePage({ searchParams }: PageProps<"/me">) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/me");
  const lang = await getLang();
  const tr = translator(lang);
  const saved = (await searchParams).saved === "1";
  const [{ data: profile }, { data: store }] = await Promise.all([
    supabase.from("profiles").select("display_name, whatsapp, city").eq("id", user.id).single(),
    supabase.from("stores").select("slug").eq("owner_id", user.id).limit(1).maybeSingle(),
  ]);

  return (
    <form action={saveProfile} className="mx-auto max-w-sm space-y-4 py-4">
      <h1 className="text-xl font-bold">{tr("profile")}</h1>
      {store && (
        <Link href={`/stores/${store.slug}`} className="font-semibold text-brand">
          {tr("myStore")} →
        </Link>
      )}
      <div className="space-y-1">
        <label className="block text-sm font-semibold" htmlFor="display_name">{tr("displayName")}</label>
        <input id="display_name" name="display_name" defaultValue={profile?.display_name ?? ""} required className="input" dir="auto" />
      </div>
      <div className="space-y-1">
        <label className="block text-sm font-semibold" htmlFor="whatsapp">{tr("whatsapp")}</label>
        <input id="whatsapp" name="whatsapp" defaultValue={profile?.whatsapp ?? ""} inputMode="tel" dir="ltr" className="input" placeholder="01xxxxxxxxx" />
        <p className="text-xs text-foreground/60">{tr("whatsappHint")}</p>
      </div>
      <div className="space-y-1">
        <label className="block text-sm font-semibold" htmlFor="city">{tr("city")}</label>
        <select id="city" name="city" defaultValue={profile?.city ?? ""} className="input">
          <option value="">—</option>
          {CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>{c[lang]}</option>
          ))}
        </select>
      </div>
      <button className="btn w-full">{tr("save")}</button>
      {saved && <p className="text-center text-sm text-green-800">{tr("saved")}</p>}
    </form>
  );
}
