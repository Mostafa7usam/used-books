// Mirrors public.cities in the database (the 27 governorates of Egypt).
export const CITIES = [
  { slug: "cairo", en: "Cairo", ar: "القاهرة" },
  { slug: "giza", en: "Giza", ar: "الجيزة" },
  { slug: "alexandria", en: "Alexandria", ar: "الإسكندرية" },
  { slug: "qalyubia", en: "Qalyubia", ar: "القليوبية" },
  { slug: "sharqia", en: "Sharqia", ar: "الشرقية" },
  { slug: "dakahlia", en: "Dakahlia", ar: "الدقهلية" },
  { slug: "gharbia", en: "Gharbia", ar: "الغربية" },
  { slug: "monufia", en: "Monufia", ar: "المنوفية" },
  { slug: "beheira", en: "Beheira", ar: "البحيرة" },
  { slug: "kafr-el-sheikh", en: "Kafr El Sheikh", ar: "كفر الشيخ" },
  { slug: "damietta", en: "Damietta", ar: "دمياط" },
  { slug: "port-said", en: "Port Said", ar: "بورسعيد" },
  { slug: "ismailia", en: "Ismailia", ar: "الإسماعيلية" },
  { slug: "suez", en: "Suez", ar: "السويس" },
  { slug: "faiyum", en: "Faiyum", ar: "الفيوم" },
  { slug: "beni-suef", en: "Beni Suef", ar: "بني سويف" },
  { slug: "minya", en: "Minya", ar: "المنيا" },
  { slug: "asyut", en: "Asyut", ar: "أسيوط" },
  { slug: "sohag", en: "Sohag", ar: "سوهاج" },
  { slug: "qena", en: "Qena", ar: "قنا" },
  { slug: "luxor", en: "Luxor", ar: "الأقصر" },
  { slug: "aswan", en: "Aswan", ar: "أسوان" },
  { slug: "red-sea", en: "Red Sea", ar: "البحر الأحمر" },
  { slug: "new-valley", en: "New Valley", ar: "الوادي الجديد" },
  { slug: "matrouh", en: "Matrouh", ar: "مطروح" },
  { slug: "north-sinai", en: "North Sinai", ar: "شمال سيناء" },
  { slug: "south-sinai", en: "South Sinai", ar: "جنوب سيناء" },
] as const;

export const CONDITIONS = ["new", "like_new", "good", "fair"] as const;
export type Condition = (typeof CONDITIONS)[number];

export function cityName(slug: string | null | undefined, lang: "ar" | "en") {
  const c = CITIES.find((x) => x.slug === slug);
  return c ? c[lang] : "";
}

export type ListingCard = {
  listing_id: string;
  book_id: string;
  title: string;
  author: string | null;
  price_egp: number | null;
  condition: Condition | null;
  city: string | null;
  created_at: string;
  store_id: string;
  store_name: string;
  store_slug: string;
  photo_path: string | null;
  score: number;
};
