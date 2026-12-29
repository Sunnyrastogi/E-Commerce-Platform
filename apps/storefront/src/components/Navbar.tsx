"use client";

import { MARKETS } from "@kinetik/frontend-utils";
import {
  ChevronDown,
  Heart,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { CartDrawer } from "@/components/CartDrawer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useStore } from "@/store/useStore";

const NAV_GROUPS = [
  {
    label: "Men",
    href: "/shop?gender=MEN",
    links: [
      { label: "Oversized Tees", href: "/shop?gender=MEN&category=oversized-tees" },
      { label: "Graphic Tees", href: "/shop?gender=MEN&q=graphic" },
      { label: "Hoodies & Fleece", href: "/shop?gender=MEN&category=hoodies" },
      { label: "Cargos & Trousers", href: "/shop?gender=MEN&category=cargos-trousers" },
      { label: "Footwear", href: "/shop?gender=MEN&category=footwear" },
    ],
  },
  {
    label: "Women",
    href: "/shop?gender=WOMEN",
    links: [
      { label: "Tops & Tanks", href: "/shop?gender=WOMEN" },
      { label: "Oversized Tees", href: "/shop?gender=WOMEN&category=oversized-tees" },
      { label: "Boxy Hoodies", href: "/shop?gender=WOMEN&category=hoodies" },
      { label: "Sneakers", href: "/shop?gender=WOMEN&category=footwear" },
    ],
  },
  { label: "Unisex", href: "/shop?gender=UNISEX", links: [] },
  { label: "Drops", href: "/collections", links: [] },
  { label: "Shop All", href: "/shop", links: [] },
];

export function Navbar() {
  const router = useRouter();
  const { cart, wishlist, currency, setMarket, user, logout, setCartDrawerOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  function handleLogout() {
    logout();
    setUserMenuOpen(false);
    setMobileOpen(false);
    router.push("/");
  }

  const initials = user
    ? user.full_name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "";

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#0E0E10]/10 bg-[#F8F7F4]/95 backdrop-blur">
        <div className="bg-[#0E0E10] px-4 py-1.5 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F8F7F4]">
          Drop 01: Concrete Pulse · Free Express Shipping Over ₹1,999 / $95 · Ships Worldwide
        </div>

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Hamburger (Mobile/Tablet) + Brand + Desktop Nav */}
          <div className="flex items-center gap-3 lg:gap-8">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="p-1.5 hover:bg-black/5 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" aria-label="GENSWAG Home">
              <BrandLogo tone="dark" size="md" showTagline />
            </Link>

            <nav className="hidden items-center gap-6 text-[11px] font-bold uppercase tracking-[0.16em] text-[#0E0E10]/80 lg:flex">
              {NAV_GROUPS.map((group) => (
                <div key={group.label} className="group relative py-5">
                  <Link href={group.href} className="flex items-center gap-1 hover:text-[#E11D2E]">
                    {group.label}
                    {group.links.length > 0 ? <ChevronDown className="h-3 w-3 opacity-60" /> : null}
                  </Link>
                  {group.links.length > 0 ? (
                    <div className="pointer-events-none absolute left-0 top-full w-56 border border-black/10 bg-white p-3 opacity-0 shadow-lg transition group-hover:pointer-events-auto group-hover:opacity-100">
                      <ul className="space-y-1.5">
                        {group.links.map((l) => (
                          <li key={l.href}>
                            <Link
                              href={l.href}
                              className="block px-2 py-1.5 text-[11px] font-semibold normal-case tracking-normal text-neutral-700 hover:bg-[#F8F7F4] hover:text-[#E11D2E]"
                            >
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ))}
            </nav>
          </div>

          {/* Right: Market + Icons */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <select
              aria-label="Select shipping market and currency"
              value={currency}
              onChange={(e) => {
                const found = MARKETS.find((m) => m.currency === e.target.value);
                if (found) setMarket(found.country as "IN" | "US" | "GB" | "DE", found.currency);
              }}
              className="hidden border border-[#0E0E10]/20 bg-transparent px-2 py-1 text-[10px] font-bold uppercase tracking-[0.14em] md:block"
            >
              {MARKETS.map((m) => (
                <option key={m.currency} value={m.currency}>
                  {m.country} · {m.currency}
                </option>
              ))}
            </select>

            <ThemeToggle />

            <Link href="/search" aria-label="Search products" className="p-2 hover:text-[#E11D2E]">
              <Search className="h-4 w-4" />
            </Link>

            <Link href="/wishlist" aria-label="Wishlist" className="relative p-2 hover:text-[#E11D2E]">
              <Heart className="h-4 w-4" />
              {wishlist.length > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center bg-[#E11D2E] text-[9px] font-bold text-white">
                  {wishlist.length}
                </span>
              ) : null}
            </Link>

            {/* Account / Sign In Dropdown */}
            <div className="relative">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((o) => !o)}
                    aria-label="Account menu"
                    className="flex h-8 w-8 items-center justify-center bg-[#0E0E10] text-[10px] font-black text-white"
                  >
                    {initials || "KS"}
                  </button>
                  {userMenuOpen ? (
                    <div className="absolute right-0 top-10 w-56 border border-black/10 bg-white p-2 shadow-xl">
                      <div className="border-b border-black/10 px-3 py-2">
                        <p className="truncate text-xs font-bold">{user.full_name}</p>
                        <p className="truncate text-[10px] text-neutral-500">{user.email}</p>
                      </div>
                      <Link
                        href="/account"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-[#F8F7F4]"
                      >
                        <User className="h-3.5 w-3.5" /> My Profile
                      </Link>
                      <Link
                        href="/orders"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-[#F8F7F4]"
                      >
                        <Package className="h-3.5 w-3.5" /> Orders &amp; Tracking
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold text-[#E11D2E] hover:bg-red-50"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign Out
                      </button>
                    </div>
                  ) : null}
                </>
              ) : (
                <Link
                  href="/login"
                  aria-label="Sign in"
                  className="inline-flex items-center gap-1.5 border border-[#0E0E10]/20 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] hover:bg-[#0E0E10] hover:text-white"
                >
                  <User className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping bag"
              className="relative p-2 hover:text-[#E11D2E]"
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 ? (
                <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center bg-[#0E0E10] text-[9px] font-bold text-[#F8F7F4]">
                  {cartCount}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Slide-Out Menu */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex bg-black/50 lg:hidden">
          <div className="flex h-full w-80 max-w-[85vw] flex-col bg-[#F8F7F4] shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
              <BrandLogo tone="dark" size="sm" showTagline />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              <ul className="space-y-4">
                {NAV_GROUPS.map((group) => (
                  <li key={group.label} className="border-b border-black/10 pb-3">
                    <Link
                      href={group.href}
                      onClick={() => setMobileOpen(false)}
                      className="block text-sm font-black uppercase tracking-[0.14em]"
                    >
                      {group.label}
                    </Link>
                    {group.links.length > 0 ? (
                      <ul className="mt-2 space-y-1.5 pl-3">
                        {group.links.map((l) => (
                          <li key={l.href}>
                            <Link
                              href={l.href}
                              onClick={() => setMobileOpen(false)}
                              className="text-xs text-neutral-600"
                            >
                              {l.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>

              <div className="mt-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500">
                  Market &amp; Currency
                </p>
                <select
                  value={currency}
                  onChange={(e) => {
                    const found = MARKETS.find((m) => m.currency === e.target.value);
                    if (found) setMarket(found.country as "IN" | "US" | "GB" | "DE", found.currency);
                  }}
                  className="mt-2 w-full border border-black/20 bg-white px-3 py-2 text-xs font-bold"
                >
                  {MARKETS.map((m) => (
                    <option key={m.currency} value={m.currency}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="border-t border-black/10 bg-white p-5">
              {user ? (
                <div className="space-y-2">
                  <p className="text-xs font-bold">{user.full_name}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/account"
                      onClick={() => setMobileOpen(false)}
                      className="border border-black/20 py-2 text-center text-xs font-bold uppercase"
                    >
                      Account
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="bg-[#E11D2E] py-2 text-xs font-bold uppercase text-white"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="bg-[#0E0E10] py-2.5 text-center text-xs font-bold uppercase text-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="border border-[#0E0E10] py-2.5 text-center text-xs font-bold uppercase"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            className="flex-1"
            aria-label="Close mobile menu overlay"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      ) : null}

      <CartDrawer />
    </>
  );
}
