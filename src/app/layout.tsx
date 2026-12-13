import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import { Header } from "@/components/header";
import { getLang } from "@/lib/lang";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
});

export const metadata: Metadata = {
  title: { default: "My Bookshelf | رف كتبي", template: "%s | My Bookshelf" },
  description: "Buy and sell used books across Egypt. اشترِ وبِع الكتب المستعملة في كل مصر.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#8a4b1f",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className={`${cairo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Header lang={lang} />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-4">{children}</main>
      </body>
    </html>
  );
}
