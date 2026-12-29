"use client";

import { Badge, Button, StatCard } from "@kinetik/ui";
import { Activity, AlertTriangle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const INITIAL_SERVICES = [
  { name: "catalog-service", port: 8001, owns: "Products, Variants, Sizing, Media", health: "unknown" },
  { name: "inventory-service", port: 8002, owns: "Warehouses, Stock, Reservations", health: "unknown" },
  { name: "pricing-service", port: 8003, owns: "Price Lists, Promotions, Coupons", health: "unknown" },
  { name: "identity-service", port: 8004, owns: "Auth, RBAC, MFA, Audit Logs", health: "unknown" },
  { name: "customer-service", port: 8005, owns: "Profiles, Int'l Addresses", health: "unknown" },
  { name: "cart-service", port: 8006, owns: "Carts, Login Merge, Wishlist", health: "unknown" },
  { name: "order-service", port: 8007, owns: "Order Lifecycle, Returns", health: "unknown" },
  { name: "payment-service", port: 8008, owns: "Razorpay & Stripe Webhooks", health: "unknown" },
  { name: "shipping-service", port: 8009, owns: "Shiprocket, DHL, FedEx", health: "unknown" },
  { name: "search-service", port: 8010, owns: "FTS Index, Facets, Suggestions", health: "unknown" },
  { name: "notification-service", port: 8011, owns: "Templates, Mailpit / SES", health: "unknown" },
  { name: "analytics-service", port: 8012, owns: "Events & KPI Summaries", health: "unknown" },
];

const WEEKLY_REVENUE = [
  { day: "Mon", value: 42 },
  { day: "Tue", value: 58 },
  { day: "Wed", value: 51 },
  { day: "Thu", value: 76 },
  { day: "Fri", value: 94 },
  { day: "Sat", value: 100 },
  { day: "Sun", value: 83 },
];

export default function AdminDashboard() {
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [checking, setChecking] = useState(false);

  async function runHealthProbe() {
    setChecking(true);
    const results = await Promise.all(
      services.map(async (svc) => {
        try {
          const res = await fetch(`http://127.0.0.1:${svc.port}/health/live/`, {
            signal: AbortSignal.timeout(1500),
          });
          return { ...svc, health: res.ok ? "online" : "degraded" };
        } catch {
          return { ...svc, health: "offline" };
        }
      })
    );
    setServices(results);
    setChecking(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E11D2E]">
            Operations Overview
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={runHealthProbe} disabled={checking}>
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking..." : "Check Services"}
          </Button>
          <Link href="/products/new">
            <Button>+ New Product</Button>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (7d Sample)" value="₹4,82,900" sublabel="+18.4% vs last week" />
        <StatCard label="Orders Pending" value="14" sublabel="6 ready to pack · 8 awaiting pickup" />
        <StatCard label="Active Products" value="6 Seeded" sublabel="104 generated SKUs" />
        <StatCard label="Low Stock Alerts" value="3 SKUs" sublabel="Below threshold (<= 5 units)" />
      </div>

      {/* Charts + Alerts Row */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="border border-black/10 bg-white p-5 xl:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em]">
              <Activity className="h-4 w-4 text-[#E11D2E]" /> Weekly Revenue Trend
            </h2>
            <span className="text-[10px] font-semibold uppercase text-neutral-500">INR · Last 7 Days</span>
          </div>
          <div className="mt-6 flex h-44 items-end gap-3 sm:gap-5">
            {WEEKLY_REVENUE.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                <div className="flex w-full items-end bg-neutral-100" style={{ height: "140px" }}>
                  <div
                    className="w-full bg-[#0E0E10] transition-all hover:bg-[#E11D2E]"
                    style={{ height: `${d.value}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold uppercase text-neutral-500">{d.day}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-black/10 bg-white p-5 xl:col-span-4">
          <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em]">
            <AlertTriangle className="h-4 w-4 text-amber-600" /> Low-Stock Alerts
          </h2>
          <div className="mt-4 space-y-3 text-xs">
            {[
              { sku: "MNT-OBS-M", wh: "BOM-01", left: 3 },
              { sku: "BLH-ASH-L", wh: "BOM-01", left: 2 },
              { sku: "ALC-BON-UK9", wh: "LON-01", left: 4 },
            ].map((a) => (
              <div key={a.sku} className="flex items-center justify-between border border-amber-200 bg-amber-50 p-3">
                <div>
                  <p className="font-mono font-bold">{a.sku}</p>
                  <p className="text-[10px] text-neutral-600">Warehouse {a.wh}</p>
                </div>
                <Badge tone="warning">{a.left} LEFT</Badge>
              </div>
            ))}
          </div>
          <Link href="/inventory" className="mt-4 block text-center text-[11px] font-bold uppercase underline">
            Manage Inventory
          </Link>
        </section>
      </div>

      {/* Service Health Table */}
      <section className="border border-black/10 bg-white">
        <div className="border-b border-black/10 px-5 py-4">
          <h2 className="text-xs font-black uppercase tracking-[0.16em]">
            12-Microservice Architecture Matrix
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-neutral-100 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-600">
              <tr>
                <th className="px-5 py-3">Service</th>
                <th className="px-5 py-3">Port</th>
                <th className="px-5 py-3">Data Ownership</th>
                <th className="px-5 py-3">Live Probe</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {services.map((svc) => (
                <tr key={svc.name}>
                  <td className="px-5 py-3 font-mono font-semibold">{svc.name}</td>
                  <td className="px-5 py-3 font-mono">:{svc.port}</td>
                  <td className="px-5 py-3 text-neutral-600">{svc.owns}</td>
                  <td className="px-5 py-3">
                    <Badge
                      tone={
                        svc.health === "online"
                          ? "success"
                          : svc.health === "offline"
                            ? "danger"
                            : svc.health === "degraded"
                              ? "warning"
                              : "neutral"
                      }
                    >
                      {svc.health.toUpperCase()}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
