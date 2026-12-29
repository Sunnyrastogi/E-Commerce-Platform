import Link from "next/link";

export default function CollectionsPage() {
  const drops = [
    { title: "Drop 01: Concrete Pulse", desc: "Heavyweight essentials engineered for brutalist urban rotation.", href: "/shop", img: "/images/hero-concrete.jpg" },
    { title: "280GSM Core Tees", desc: "Structured drop-shoulder cotton tees in foundational washes.", href: "/shop?category=oversized-tees", img: "/images/product-tee-obsidian.jpg" },
    { title: "420GSM Fleece Lab", desc: "Boxy loopback hoodies built for layered global climates.", href: "/shop?category=hoodies", img: "/images/product-hoodie-ash.jpg" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black uppercase tracking-tight">Collections</h1>
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {drops.map((d) => (
          <Link key={d.title} href={d.href} className="group block border border-black/10 bg-white">
            <div className="aspect-[4/5] overflow-hidden bg-[#E5E2DC]">
              <img src={d.img} alt={d.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </div>
            <div className="p-5">
              <h2 className="text-sm font-black uppercase tracking-[0.12em]">{d.title}</h2>
              <p className="mt-1.5 text-xs text-neutral-600">{d.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
