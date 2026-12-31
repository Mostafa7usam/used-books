export function supabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
  return url;
}

export function supabaseKey() {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!key) throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set");
  return key;
}

export function photoUrl(path: string | null | undefined) {
  if (!path) return null;
  // Covers for stores built from Facebook posts ship with the app.
  if (path.startsWith("/covers/")) return path;
  return `${supabaseUrl()}/storage/v1/object/public/listing-photos/${path}`;
}
