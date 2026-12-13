"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CITIES, CONDITIONS, type Condition } from "@/lib/constants";
import { translator, type Lang } from "@/lib/i18n";
import { resizeImage } from "@/lib/resize-image";
import { createClient } from "@/lib/supabase/client";

type BookMatch = { id: string; title: string; author: string | null; isbn: string | null; score: number };

const MAX_PHOTOS = 5;
const ARABIC = /[؀-ۿ]/;

export function SellForm({ lang, userId, defaultCity }: { lang: Lang; userId: string; defaultCity: string }) {
  const tr = translator(lang);
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [isbn, setIsbn] = useState("");
  const [matches, setMatches] = useState<BookMatch[]>([]);
  const [book, setBook] = useState<BookMatch | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [condition, setCondition] = useState<Condition>("good");
  const [price, setPrice] = useState("");
  const [city, setCity] = useState(defaultCity);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Suggest existing catalogue books while the seller types the title.
  const showMatches = !book && !dismissed && title.trim().length >= 3;
  useEffect(() => {
    if (!showMatches) return;
    const timer = setTimeout(async () => {
      const { data } = await createClient().rpc("match_books", { q: title, max_results: 5 });
      setMatches((data ?? []) as BookMatch[]);
    }, 300);
    return () => clearTimeout(timer);
  }, [title, showMatches]);

  function pickPhotos(files: FileList | null) {
    if (!files) return;
    setPhotos((prev) => [...prev, ...Array.from(files)].slice(0, MAX_PHOTOS));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    try {
      const { data: store, error: storeError } = await supabase.rpc("my_store").single<{ id: string }>();
      if (storeError) throw storeError;

      let bookId = book?.id;
      if (!bookId) {
        const cleanIsbn = isbn.toUpperCase().replace(/[^0-9X]/g, "") || null;
        const { data, error } = await supabase
          .from("books")
          .insert({
            title: title.trim(),
            author: author.trim() || null,
            isbn: cleanIsbn,
            language: ARABIC.test(title) ? "ar" : "en",
            created_by: userId,
          })
          .select("id")
          .single();
        if (error && error.code === "23505" && cleanIsbn) {
          // A book with this ISBN already exists: reuse it.
          const existing = await supabase.from("books").select("id").eq("isbn", cleanIsbn).is("merged_into", null).single();
          if (existing.error) throw existing.error;
          bookId = existing.data.id;
        } else if (error) {
          throw error;
        } else {
          bookId = data.id;
        }
      }

      const { data: listing, error: listingError } = await supabase
        .from("listings")
        .insert({
          store_id: store.id,
          book_id: bookId,
          price_egp: Number(price),
          condition,
          city: city || null,
          notes: notes.trim() || null,
        })
        .select("id")
        .single();
      if (listingError) throw listingError;

      for (const [position, file] of photos.entries()) {
        const blob = await resizeImage(file);
        const path = `${userId}/${listing.id}/${position}-${crypto.randomUUID().slice(0, 8)}.jpg`;
        const upload = await supabase.storage.from("listing-photos").upload(path, blob, { contentType: "image/jpeg" });
        if (upload.error) throw upload.error;
        const row = await supabase.from("listing_photos").insert({ listing_id: listing.id, path, position });
        if (row.error) throw row.error;
      }

      router.push(`/listings/${listing.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String((err as { message?: string })?.message ?? err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-lg space-y-4">
      <h1 className="text-xl font-bold">{tr("sell")}</h1>

      <div className="space-y-1">
        <label className="block text-sm font-semibold" htmlFor="title">
          {tr("title")}
        </label>
        {book ? (
          <div className="flex items-center justify-between rounded-lg border border-brand bg-brand-soft p-3">
            <div>
              <p className="font-semibold" dir="auto">
                {book.title}
              </p>
              {book.author && <p className="text-sm text-foreground/70" dir="auto">{book.author}</p>}
            </div>
            <button type="button" className="text-sm font-semibold text-brand" onClick={() => setBook(null)}>
              {tr("change")}
            </button>
          </div>
        ) : (
          <input
            id="title"
            required
            dir="auto"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDismissed(false);
            }}
            className="input"
            autoComplete="off"
          />
        )}
        {showMatches && matches.length > 0 && (
          <div className="rounded-lg border border-line bg-white p-2">
            <p className="px-1 pb-1 text-sm font-semibold">{tr("isItOneOfThese")}</p>
            <ul>
              {matches.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setBook(m);
                      setTitle(m.title);
                      setAuthor(m.author ?? "");
                    }}
                    className="w-full rounded px-2 py-2 text-start hover:bg-brand-soft"
                  >
                    <span className="font-semibold" dir="auto">{m.title}</span>
                    {m.author && <span className="text-sm text-foreground/60" dir="auto"> · {m.author}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setDismissed(true)} className="w-full px-2 py-2 text-start text-sm text-brand">
              {tr("newBook")}
            </button>
          </div>
        )}
      </div>

      {!book && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label className="block text-sm font-semibold" htmlFor="author">
              {tr("author")}
            </label>
            <input id="author" dir="auto" value={author} onChange={(e) => setAuthor(e.target.value)} className="input" />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-semibold" htmlFor="isbn">
              {tr("isbnOptional")}
            </label>
            <input id="isbn" dir="ltr" inputMode="numeric" value={isbn} onChange={(e) => setIsbn(e.target.value)} className="input" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="block text-sm font-semibold" htmlFor="price">
            {tr("price")} ({tr("egp")})
          </label>
          <input
            id="price"
            required
            inputMode="numeric"
            pattern="[0-9]{1,6}"
            value={price}
            onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, ""))}
            className="input"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-sm font-semibold" htmlFor="condition">
            {tr("condition")}
          </label>
          <select id="condition" value={condition} onChange={(e) => setCondition(e.target.value as Condition)} className="input">
            {CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {tr(`cond_${c}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-semibold" htmlFor="city">
          {tr("city")}
        </label>
        <select id="city" required value={city} onChange={(e) => setCity(e.target.value)} className="input">
          <option value="" disabled>
            —
          </option>
          {CITIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c[lang]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-semibold" htmlFor="notes">
          {tr("notes")}
        </label>
        <textarea id="notes" dir="auto" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className="input" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-semibold" htmlFor="photos">
          {tr("photos")}
        </label>
        <input
          id="photos"
          type="file"
          accept="image/*"
          multiple
          disabled={photos.length >= MAX_PHOTOS}
          onChange={(e) => pickPhotos(e.target.files)}
          className="block w-full text-sm"
        />
        {photos.length > 0 && (
          <ul className="flex gap-2 overflow-x-auto">
            {photos.map((file, i) => (
              <li key={i} className="relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={URL.createObjectURL(file)} alt="" className="h-24 w-18 rounded object-cover" />
                <button
                  type="button"
                  aria-label="Remove"
                  onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}
                  className="absolute -end-1 -top-1 h-6 w-6 rounded-full bg-foreground text-xs text-white"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && <p className="rounded bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <button className="btn w-full" disabled={busy}>
        {busy ? tr("publishing") : tr("publish")}
      </button>
    </form>
  );
}
