const PAGES: Record<string, { title: string; body: string }> = {
  about: {
    title: "About GENSWAG",
    body: "Founded between Mumbai and Seoul, GENSWAG engineers architectural streetwear in heavyweight natural fabrics for India and global markets.",
  },
  contact: {
    title: "Contact",
    body: "Reach our support team at support@genswag.in or track orders directly inside the Orders portal.",
  },
  shipping: {
    title: "Shipping Policy",
    body: "India orders ship via Shiprocket Express Air within 24 hours. International orders ship worldwide via DHL/FedEx with full tracking.",
  },
  returns: {
    title: "Returns & Exchanges",
    body: "Unworn items with original tags are eligible for 14-day hassle-free exchange or refund coordination.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "We never store raw payment card numbers or CVV. Sessions use secure HttpOnly cookies and encrypted transport.",
  },
  terms: {
    title: "Terms & Conditions",
    body: "Final prices, taxes, and inventory availability are validated server-side before order capture.",
  },
};

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug] ?? PAGES.about;
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black uppercase tracking-tight">{page.title}</h1>
      <p className="mt-4 text-sm leading-relaxed text-neutral-700">{page.body}</p>
    </div>
  );
}
