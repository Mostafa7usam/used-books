import { translator, type Lang } from "@/lib/i18n";

export function SearchBox({ lang, defaultValue }: { lang: Lang; defaultValue?: string }) {
  const tr = translator(lang);
  return (
    <form action="/search" className="flex gap-2" role="search">
      <input
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder={tr("searchPlaceholder")}
        className="input"
        enterKeyHint="search"
      />
      <button className="btn shrink-0">{tr("search")}</button>
    </form>
  );
}
