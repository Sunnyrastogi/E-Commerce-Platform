"use client";

import type { CurrencyCode } from "@kinetik/frontend-types";
import { computeDiscountPercent, formatMoney } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useAdminData } from "@/lib/adminStore";

export default function PricingAdminPage() {
  const { data, update } = useAdminData();
  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const [couponCode, setCouponCode] = useState("");
  const mult: Record<CurrencyCode, number> = { INR: 1, USD: 0.012, GBP: 0.0095, EUR: 0.011 };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Pricing &amp; Promotions
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Integer minor units · Synced across all persisted Admin products.
          </p>
        </div>
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
          className="border border-black/20 bg-white px-3 py-2 text-xs font-bold uppercase"
        >
          <option value="INR">India · INR</option>
          <option value="USD">United States · USD</option>
          <option value="GBP">United Kingdom · GBP</option>
          <option value="EUR">Europe · EUR</option>
        </select>
      </div>

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">MRP</th>
              <th className="px-4 py-3">Selling Price</th>
              <th className="px-4 py-3">Discount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {data.products.map((p) => {
              const mrp = Math.round(p.mrpInr * 100 * mult[currency]);
              const sell = Math.round(p.sellingInr * 100 * mult[currency]);
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold">{p.name}</td>
                  <td className="px-4 py-3 text-neutral-500 line-through">{formatMoney(mrp, currency)}</td>
                  <td className="px-4 py-3 font-bold">
                    {currency === "INR" ? (
                      <input
                        type="number"
                        min={1}
                        max={p.mrpInr}
                        value={p.sellingInr}
                        onChange={(e) => {
                          const val = Math.min(Number(e.target.value) || 0, p.mrpInr);
                          update((prev) => ({
                            ...prev,
                            products: prev.products.map((x) =>
                              x.id === p.id ? { ...x, sellingInr: val } : x
                            ),
                          }));
                        }}
                        className="w-24 border border-black/20 px-2 py-1 text-xs font-bold"
                      />
                    ) : (
                      formatMoney(sell, currency)
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="accent">{computeDiscountPercent(mrp, sell)}% OFF</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="border border-black/10 bg-white p-5">
        <h2 className="text-xs font-black uppercase tracking-[0.16em]">Coupon Codes</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="NEWCODE"
            className="border border-black/20 px-3 py-2 font-mono text-xs"
          />
          <Button
            onClick={() => {
              if (!couponCode.trim()) return;
              update((prev) => ({
                ...prev,
                coupons: [
                  ...prev.coupons,
                  { code: couponCode.trim(), discount: "10% OFF Cart", minOrder: "₹1,500", active: true },
                ],
              }));
              setCouponCode("");
            }}
          >
            Add Coupon
          </Button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data.coupons.map((c, idx) => (
            <div key={`${c.code}-${idx}`} className="flex items-center justify-between border border-black/10 p-3 text-xs">
              <div>
                <p className="font-mono font-black">{c.code}</p>
                <p className="text-neutral-600">{c.discount} · Min {c.minOrder}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    update((prev) => ({
                      ...prev,
                      coupons: prev.coupons.map((x, i) =>
                        i === idx ? { ...x, active: !x.active } : x
                      ),
                    }))
                  }
                >
                  <Badge tone={c.active ? "success" : "neutral"}>{c.active ? "ACTIVE" : "PAUSED"}</Badge>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${c.code}`}
                  onClick={() =>
                    update((prev) => ({
                      ...prev,
                      coupons: prev.coupons.filter((_, i) => i !== idx),
                    }))
                  }
                  className="text-neutral-400 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
