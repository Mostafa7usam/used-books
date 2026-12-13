import { redirect } from "next/navigation";
import { getLang } from "@/lib/lang";
import { getUser } from "@/lib/supabase/server";
import { SellForm } from "./sell-form";

export const metadata = { title: "Sell a book" };

export default async function SellPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/sell");
  const { data: profile } = await supabase.from("profiles").select("city").eq("id", user.id).maybeSingle();
  return <SellForm lang={await getLang()} userId={user.id} defaultCity={profile?.city ?? ""} />;
}
