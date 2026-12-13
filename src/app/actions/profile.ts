"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CITIES } from "@/lib/constants";
import { getUser } from "@/lib/supabase/server";

export async function saveProfile(formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/me");
  const city = String(formData.get("city") ?? "");
  const whatsapp = String(formData.get("whatsapp") ?? "").replace(/[^0-9+]/g, "").slice(0, 20) || null;
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: String(formData.get("display_name") ?? "").trim().slice(0, 80),
      whatsapp,
      city: CITIES.some((c) => c.slug === city) ? city : null,
    })
    .eq("id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/me");
  redirect("/me?saved=1");
}
