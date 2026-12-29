"use client";

import {
  Boxes,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Ruler,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminBrandLogo } from "@/components/AdminBrandLogo";
import { AdminThemeToggle } from "@/components/AdminThemeToggle";

const NAV = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Products", href: "/products", icon: Package },
  { label: "Categories", href: "/categories", icon: FolderTree },
  { label: "Media Library", href: "/media", icon: ImageIcon },
  { label: "Size & Charts", href: "/sizing", icon: Ruler },
  { label: "Inventory", href: "/inventory", icon: Boxes },
  { label: "Pricing & Promos", href: "/pricing", icon: Tag },
  { label: "Orders", href: "/orders", icon: ShoppingBag },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Settings & RBAC", href: "/settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [adminRole, setAdminRole] = useState<string>("SUPER_ADMIN");
  const [hasLiveJwt, setHasLiveJwt] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("kinetik-admin-session");
      if (saved) {
        const parsed = JSON.parse(saved) as { email: string; role: string; accessToken?: string };
        setAdminEmail(parsed.email);
        setAdminRole(parsed.role);
        setHasLiveJwt(Boolean(parsed.accessToken));
      } else {
        setHasLiveJwt(false);
      }
    } catch {
      setHasLiveJwt(false);
    }
  }, [pathname]);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  function handleLogout() {
    window.localStorage.removeItem("kinetik-admin-session");
    setAdminEmail(null);
    router.push("/login");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0E0E10] text-[#F8F7F4]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <AdminBrandLogo />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
          className="p-1 text-neutral-400 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] transition ${
                active
                  ? "bg-[#E11D2E] text-white"
                  : "text-neutral-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        {adminEmail ? (
          <div className="mb-3">
            <p className="truncate text-xs font-bold">{adminEmail}</p>
            <p className="text-[10px] font-mono text-emerald-400">{adminRole}</p>
          </div>
        ) : (
          <Link
            href="/login"
            onClick={() => setSidebarOpen(false)}
            className="mb-3 block bg-white/10 px-3 py-2 text-center text-[10px] font-bold uppercase tracking-[0.14em] hover:bg-white/20"
          >
            Admin Sign In
          </Link>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 border border-white/20 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-300 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F4F2] text-[#0E0E10]">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile & Tablet Drawer */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 flex bg-black/50 lg:hidden">
          <div className="h-full w-64 shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            className="flex-1"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar overlay"
          />
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile/Tablet Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-black/10 bg-white px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="p-1.5 hover:bg-black/5 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-black uppercase tracking-[0.18em] lg:hidden">
              GENSWAG OPS
            </span>
            <span className="hidden text-[11px] font-bold uppercase tracking-[0.16em] text-neutral-500 lg:inline">
              International Fashion Commerce Platform
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className={`hidden px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em] sm:inline-block ${
                hasLiveJwt
                  ? "bg-emerald-700 text-white"
                  : "bg-amber-500 text-[#0B0B0D]"
              }`}
            >
              {hasLiveJwt ? "LIVE JWT" : "PREVIEW ONLY — SIGN IN"}
            </Link>
            <AdminThemeToggle />
            <a
              href="http://localhost:3000"
              target="_blank"
              rel="noreferrer"
              className="border border-black/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] hover:bg-[#0E0E10] hover:text-white"
            >
              View Storefront
            </a>
            {!adminEmail ? (
              <Link
                href="/login"
                className="bg-[#0E0E10] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white"
              >
                Sign In
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="hidden border border-[#E11D2E]/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white sm:inline-block"
              >
                Sign Out
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
