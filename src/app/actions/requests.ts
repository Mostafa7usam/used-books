"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

type Status = "accepted" | "declined" | "completed" | "cancelled";

export async function setRequestStatus(requestId: string, status: Status) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/requests");
  const { error } = await supabase.from("book_requests").update({ status }).eq("id", requestId);
  if (error) throw new Error(error.message);
  revalidatePath("/requests");
}

export async function rateStore(requestId: string, storeId: string, formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/requests");
  const stars = Math.min(5, Math.max(1, Number(formData.get("stars")) || 5));
  const comment = String(formData.get("comment") ?? "").slice(0, 500) || null;
  const { error } = await supabase
    .from("ratings")
    .insert({ request_id: requestId, store_id: storeId, rater_id: user.id, stars, comment });
  if (error) throw new Error(error.message);
  revalidatePath("/requests");
}
