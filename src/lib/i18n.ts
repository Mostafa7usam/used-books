export type Lang = "ar" | "en";

const dict = {
  appName: { ar: "رف كتبي", en: "My Bookshelf" },
  tagline: {
    ar: "كتب مستعملة من قراء في كل مصر",
    en: "Used books from readers all over Egypt",
  },
  searchPlaceholder: { ar: "ابحث بعنوان الكتاب أو المؤلف أو ISBN", en: "Search by title, author or ISBN" },
  search: { ar: "بحث", en: "Search" },
  sell: { ar: "بيع كتاب", en: "Sell a book" },
  signIn: { ar: "تسجيل الدخول", en: "Sign in" },
  signOut: { ar: "تسجيل الخروج", en: "Sign out" },
  myRequests: { ar: "طلباتي", en: "My requests" },
  myStore: { ar: "متجري", en: "My store" },
  newest: { ar: "أحدث الكتب", en: "Newest books" },
  results: { ar: "نتائج", en: "results" },
  noResults: {
    ar: "لا توجد نتائج. جرّب كلمة أخرى أو أزل بعض الفلاتر.",
    en: "No results. Try another word or remove some filters.",
  },
  allCities: { ar: "كل المحافظات", en: "All governorates" },
  anyCondition: { ar: "أي حالة", en: "Any condition" },
  minPrice: { ar: "أقل سعر", en: "Min price" },
  maxPrice: { ar: "أعلى سعر", en: "Max price" },
  sortRelevance: { ar: "الأكثر صلة", en: "Best match" },
  sortCheapest: { ar: "الأرخص", en: "Cheapest" },
  sortNewest: { ar: "الأحدث", en: "Newest" },
  egp: { ar: "ج.م", en: "EGP" },
  by: { ar: "تأليف", en: "by" },
  soldBy: { ar: "البائع", en: "Sold by" },
  condition: { ar: "الحالة", en: "Condition" },
  city: { ar: "المحافظة", en: "Governorate" },
  price: { ar: "السعر", en: "Price" },
  askPrice: { ar: "السعر عند البائع", en: "Ask for price" },
  notes: { ar: "ملاحظات", en: "Notes" },
  wantThis: { ar: "أريد هذا الكتاب", en: "I want this book" },
  requestSent: { ar: "تم إرسال طلبك للبائع.", en: "Your request was sent to the seller." },
  messageToSeller: { ar: "رسالة للبائع (اختياري)", en: "Message to the seller (optional)" },
  signInToRequest: { ar: "سجّل الدخول لطلب الكتاب", en: "Sign in to request this book" },
  ownListing: { ar: "هذا كتابك", en: "This is your listing" },
  markSold: { ar: "تم البيع", en: "Mark as sold" },
  removeListing: { ar: "حذف الإعلان", en: "Remove listing" },
  rating: { ar: "التقييم", en: "Rating" },
  noRatings: { ar: "لا توجد تقييمات بعد", en: "No ratings yet" },
  activeListings: { ar: "كتب معروضة", en: "books for sale" },
  unclaimedStore: {
    ar: "هذا المتجر لم يطالب به صاحبه بعد. سنبلغه بطلبك.",
    en: "This store has not been claimed by its owner yet. We will pass your request on.",
  },
  fromFacebook: {
    ar: "أضفنا هذا المتجر من منشور في مجموعة على فيسبوك، ولم يؤكده صاحبه بعد.",
    en: "We added this store from a Facebook group post. The seller has not confirmed it yet.",
  },
  openMessenger: { ar: "افتح محادثة ماسنجر", en: "Open Messenger chat" },
  sellerPost: { ar: "حساب البائع في المجموعة", en: "Seller's group profile" },
  title: { ar: "عنوان الكتاب", en: "Book title" },
  author: { ar: "المؤلف", en: "Author" },
  isbnOptional: { ar: "ISBN (اختياري)", en: "ISBN (optional)" },
  isItOneOfThese: { ar: "هل هو أحد هذه الكتب؟", en: "Is it one of these?" },
  newBook: { ar: "لا، كتاب جديد", en: "No, it's a different book" },
  selected: { ar: "تم الاختيار", en: "Selected" },
  change: { ar: "تغيير", en: "Change" },
  photos: { ar: "الصور (حتى ٥)", en: "Photos (up to 5)" },
  publish: { ar: "نشر الإعلان", en: "Publish listing" },
  publishing: { ar: "جارٍ النشر…", en: "Publishing…" },
  email: { ar: "البريد الإلكتروني", en: "Email" },
  sendLink: { ar: "أرسل رابط الدخول", en: "Send sign-in link" },
  checkEmail: { ar: "افتح بريدك واضغط على الرابط لتسجيل الدخول.", en: "Check your email and tap the link to sign in." },
  continueGoogle: { ar: "المتابعة باستخدام Google", en: "Continue with Google" },
  or: { ar: "أو", en: "or" },
  asBuyer: { ar: "كتب طلبتها", en: "Books I asked for" },
  asSeller: { ar: "طلبات على كتبي", en: "Requests for my books" },
  accept: { ar: "قبول", en: "Accept" },
  decline: { ar: "رفض", en: "Decline" },
  complete: { ar: "تم التسليم", en: "Mark as done" },
  cancel: { ar: "إلغاء", en: "Cancel" },
  contact: { ar: "التواصل", en: "Contact" },
  rate: { ar: "قيّم البائع", en: "Rate the seller" },
  rated: { ar: "شكراً على تقييمك", en: "Thanks for rating" },
  nothingYet: { ar: "لا شيء بعد", en: "Nothing yet" },
  profile: { ar: "بياناتي", en: "My details" },
  displayName: { ar: "الاسم", en: "Name" },
  whatsapp: { ar: "رقم واتساب", en: "WhatsApp number" },
  save: { ar: "حفظ", en: "Save" },
  saved: { ar: "تم الحفظ", en: "Saved" },
  whatsappHint: {
    ar: "يظهر رقمك فقط لمن تقبل طلبه.",
    en: "Your number is shown only to people whose request you accept.",
  },
  status_pending: { ar: "بانتظار البائع", en: "Waiting for seller" },
  status_accepted: { ar: "مقبول", en: "Accepted" },
  status_declined: { ar: "مرفوض", en: "Declined" },
  status_completed: { ar: "مكتمل", en: "Completed" },
  status_cancelled: { ar: "ملغي", en: "Cancelled" },
  cond_new: { ar: "جديد", en: "New" },
  cond_like_new: { ar: "كالجديد", en: "Like new" },
  cond_good: { ar: "جيد", en: "Good" },
  cond_fair: { ar: "مقبول", en: "Fair" },
} as const;

export type Key = keyof typeof dict;

export function t(lang: Lang, key: Key): string {
  return dict[key][lang];
}

export function translator(lang: Lang) {
  return (key: Key) => dict[key][lang];
}

export function formatPrice(lang: Lang, egp: number | null) {
  if (egp === null) return dict.askPrice[lang];
  return `${new Intl.NumberFormat(lang === "ar" ? "ar-EG" : "en-EG").format(egp)} ${dict.egp[lang]}`;
}
