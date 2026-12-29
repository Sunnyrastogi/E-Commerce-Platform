"use client";

import { formatMoney } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { CheckCircle2, Package, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/store/useStore";

const STAGES = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"];

export default function OrdersPage() {
  const { orders } = useStore();
  const [query, setQuery] = useState("");
  const [returnNote, setReturnNote] = useState<string | null>(null);

  const filtered = query.trim()
    ? orders.filter((o) => o.orderNumber.toLowerCase().includes(query.trim().toLowerCase()))
    : orders;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-black uppercase tracking-tight">Order Tracking &amp; History</h1>

      <div className="mt-6 flex flex-col gap-2 border border-black/15 bg-white p-4 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search order number (e.g. KS-20261227-1024)"
          className="flex-1 border border-black/20 px-3 py-2.5 text-sm uppercase"
        />
        <Button onClick={() => setQuery(query.trim())}>Track Order</Button>
      </div>

      {returnNote ? (
        <p className="mt-4 border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
          {returnNote}
        </p>
      ) : null}

      <div className="mt-8 space-y-5">
        {filtered.length === 0 ? (
          <div className="border border-black/10 bg-white p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-neutral-300" />
            <p className="mt-3 text-sm font-semibold text-neutral-600">
              {orders.length === 0 ? "You haven't placed any orders yet." : "No matching order found."}
            </p>
            <Link href="/shop" className="mt-5 inline-block">
              <Button variant="outline">Shop Drop 01</Button>
            </Link>
          </div>
        ) : (
          filtered.map((ord) => {
            const activeIdx = Math.max(STAGES.indexOf(ord.status), 1);
            return (
              <div key={ord.orderNumber} className="border border-black/15 bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                  <div>
                    <p className="font-mono text-sm font-black">{ord.orderNumber}</p>
                    <p className="text-[11px] text-neutral-500">
                      {new Date(ord.createdAt).toLocaleString()} · {ord.paymentProvider} ·{" "}
                      {ord.shippingCity} {ord.shippingPostalCode}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black">
                      {formatMoney(ord.totalMinor, ord.currency)}
                    </span>
                    <Badge tone="success">{ord.status}</Badge>
                  </div>
                </div>

                {/* Tracking Progress Timeline */}
                <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {STAGES.map((stage, idx) => {
                    const done = idx <= activeIdx;
                    return (
                      <div key={stage} className="text-center">
                        <div
                          className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border ${
                            done ? "border-[#0E0E10] bg-[#0E0E10] text-white" : "border-black/20 text-neutral-300"
                          }`}
                        >
                          {idx === 4 ? (
                            <Truck className="h-3.5 w-3.5" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                        </div>
                        <p className={`mt-1 text-[9px] font-bold uppercase ${done ? "text-[#0E0E10]" : "text-neutral-400"}`}>
                          {stage}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-4 text-xs">
                  <span className="text-neutral-600">{ord.items.length} item(s)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setReturnNote(
                        `Return/exchange request opened for ${ord.orderNumber}. Reverse pickup coordinated via Shipping Service.`
                      )
                    }
                    className="border border-black/20 px-3 py-1.5 text-[10px] font-bold uppercase hover:bg-[#0E0E10] hover:text-white"
                  >
                    Request Return / Exchange
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
