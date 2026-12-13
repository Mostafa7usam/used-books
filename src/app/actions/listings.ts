"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

export async function requestBook(listingId: string, formData: FormData) {
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/listings/${listingId}`);
  const message = String(formData.get("message") ?? "").slice(0, 500) || null;
  const { error } = await supabase
    .from("book_requests")
    .insert({ listing_id: listingId, buyer_id: user.id, message });
  if (error) throw new Error(error.message);
  redirect(`/listings/${listingId}?requested=1`);
}

export async function setListingStatus(listingId: string, status: "sold" | "removed" | "active") {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("listings").update({ status }).eq("id", listingId);
  if (error) throw new Error(error.message);
  revalidatePath(`/listings/${listingId}`);
}
