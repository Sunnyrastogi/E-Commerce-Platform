"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdminData } from "@/lib/adminStore";
import { apiRequest, extractList } from "@/lib/serviceApi";

const FLOW = ["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "DELIVERED"];

interface LiveOrder {
  id: string;
  order_number: string;
  contact_email: string;
  currency: string;
  grand_total_minor: number;
  status: string;
}

export default function OrdersAdminPage() {
  const { data, update } = useAdminData();
  const [filter, setFilter] = useState("ALL");
  const [liveConnected, setLiveConnected] = useState(false);

  useEffect(() => {
    apiRequest<LiveOrder[] | { results?: LiveOrder[] }>(`${SERVICE_URLS.order}/orders/orders/`).then(
      (res) => {
        if (res.ok) {
          setLiveConnected(true);
          const list = extractList(res.data);
          if (list.length > 0) {
            update((prev) => ({
              ...prev,
              orders: list.map((o) => ({
                id: o.order_number,
                customer: o.contact_email,
                gateway: o.currency === "INR" ? "RAZORPAY" : "STRIPE",
                total: `${o.currency} ${(o.grand_total_minor / 100).toFixed(0)}`,
                status: o.status,
              })),
            }));
          }
        }
      }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible =
    filter === "ALL" ? data.orders : data.orders.filter((o) => o.status === filter);

  async function setOrderStatus(id: string, status: string) {
    await apiRequest(`${SERVICE_URLS.order}/orders/orders/${id}/transition/`, {
      method: "POST",
      body: { status },
    });
    update((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === id ? { ...o, status } : o)),
    }));
  }

  function advance(id: string) {
    const found = data.orders.find((o) => o.id === id);
    if (!found) return;
    const idx = FLOW.indexOf(found.status);
    if (idx >= 0 && idx < FLOW.length - 1) setOrderStatus(id, FLOW[idx + 1]);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Orders &amp; Returns
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Lifecycle transitions enforced by order-service (:8007) with RBAC + ownership checks.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={liveConnected ? "success" : "warning"}>
            {liveConnected ? "LIVE ORDER DB (:8007)" : "LOCAL PREVIEW (Start :8007)"}
          </Badge>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="border border-black/20 bg-white px-3 py-2 text-xs font-bold uppercase">
            <option value="ALL">All Statuses</option>
            {[...FLOW, "CANCELLED", "REFUNDED"].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Gateway</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {visible.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3 font-mono font-bold">{o.id}</td>
                <td className="px-4 py-3">{o.customer}</td>
                <td className="px-4 py-3"><Badge tone="neutral">{o.gateway}</Badge></td>
                <td className="px-4 py-3 font-bold">{o.total}</td>
                <td className="px-4 py-3">
                  <Badge tone={o.status === "DELIVERED" ? "success" : o.status === "CANCELLED" || o.status === "REFUNDED" ? "danger" : "warning"}>
                    {o.status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    {FLOW.includes(o.status) && o.status !== "DELIVERED" ? (
                      <Button variant="outline" className="px-2.5 py-1 text-[10px]" onClick={() => advance(o.id)}>
                        Advance
                      </Button>
                    ) : null}
                    {o.status !== "REFUNDED" && o.status !== "CANCELLED" ? (
                      <button
                        type="button"
                        onClick={() => setOrderStatus(o.id, o.status === "DELIVERED" ? "REFUNDED" : "CANCELLED")}
                        className="border border-red-200 px-2 py-1 text-[10px] font-bold uppercase text-red-700 hover:bg-red-50"
                      >
                        {o.status === "DELIVERED" ? "Refund" : "Cancel"}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() =>
                        update((prev) => ({ ...prev, orders: prev.orders.filter((x) => x.id !== o.id) }))
                      }
                      aria-label={`Remove ${o.id}`}
                      className="p-1 text-neutral-400 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
