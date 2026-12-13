"use client";
import { useState } from "react";
import { translator, type Lang } from "@/lib/i18n";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ lang, next }: { lang: Lang; next: string }) {
  const tr = translator(lang);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo() },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  async function google() {
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirectTo() } });
  }

  if (sent) return <p className="rounded-lg bg-green-50 p-4 font-semibold text-green-800">{tr("checkEmail")}</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{tr("signIn")}</h1>
      <button onClick={google} className="btn-ghost w-full">
        {tr("continueGoogle")}
      </button>
      <p className="text-center text-sm text-foreground/60">{tr("or")}</p>
      <form onSubmit={sendLink} className="space-y-2">
        <label className="block text-sm font-semibold" htmlFor="email">
          {tr("email")}
        </label>
        <input
          id="email"
          type="email"
          required
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
          autoComplete="email"
        />
        <button className="btn w-full" disabled={busy}>
          {tr("sendLink")}
        </button>
        {error && <p className="text-sm text-red-700">{error}</p>}
      </form>
    </div>
  );
}
