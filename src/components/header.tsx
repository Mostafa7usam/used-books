import Link from "next/link";
import { setLang } from "@/app/actions/lang";
import { signOut } from "@/app/actions/auth";
import { translator, type Lang } from "@/lib/i18n";
import { getUser } from "@/lib/supabase/server";

export async function Header({ lang }: { lang: Lang }) {
  const tr = translator(lang);
  const { user } = await getUser();
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-brand">
          {tr("appName")}
        </Link>
        <nav className="ms-auto flex items-center gap-2 text-sm">
          <Link href="/sell" className="btn px-3 py-1.5">
            {tr("sell")}
          </Link>
          {user ? (
            <>
              <Link href="/requests" className="px-2 py-1.5 font-semibold">
                {tr("myRequests")}
              </Link>
              <Link href="/me" className="hidden px-2 py-1.5 font-semibold sm:inline">
                {tr("profile")}
              </Link>
              <form action={signOut} className="hidden sm:block">
                <button className="px-2 py-1.5 text-foreground/70">{tr("signOut")}</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="px-2 py-1.5 font-semibold">
              {tr("signIn")}
            </Link>
          )}
          <form action={setLang}>
            <input type="hidden" name="lang" value={lang === "ar" ? "en" : "ar"} />
            <button className="rounded border border-line px-2 py-1 text-xs" aria-label="Language">
              {lang === "ar" ? "EN" : "عربي"}
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
