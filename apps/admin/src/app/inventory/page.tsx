"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdminData } from "@/lib/adminStore";
import { apiRequest, extractList } from "@/lib/serviceApi";

interface LiveInventoryItem {
  id: string;
  sku: string;
  warehouse_code: string;
  stock_on_hand: number;
  reserved_stock: number;
  low_stock_threshold: number;
}

export default function InventoryAdminPage() {
  const { data, update } = useAdminData();
  const [liveItems, setLiveItems] = useState<LiveInventoryItem[] | null>(null);
  const [newSku, setNewSku] = useState("");
  const [newWarehouse, setNewWarehouse] = useState("BOM-01");
  const [newQty, setNewQty] = useState(20);
  const [history, setHistory] = useState<string[]>([
    "Checks inventory-service (:8002) with verified JWT before falling back to local preview.",
  ]);

  useEffect(() => {
    apiRequest<LiveInventoryItem[] | { results?: LiveInventoryItem[] }>(
      `${SERVICE_URLS.inventory}/inventory/items/`
    ).then((res) => {
      if (res.ok) {
        const list = extractList(res.data);
        setLiveItems(list);
        if (list.length > 0) {
          update((prev) => ({
            ...prev,
            stock: list.map((it) => ({
              sku: it.sku,
              warehouse: it.warehouse_code,
              onHand: it.stock_on_hand,
              reserved: it.reserved_stock,
              threshold: it.low_stock_threshold,
            })),
          }));
        }
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function adjust(sku: string, delta: number, reason: string) {
    const liveMatch = liveItems?.find((i) => i.sku === sku);
    if (liveMatch) {
      await apiRequest(`${SERVICE_URLS.inventory}/inventory/items/${liveMatch.id}/adjust/`, {
        method: "POST",
        body: { delta_on_hand: delta, reason: delta > 0 ? "RESTOCK" : "ADJUSTMENT", note: reason },
      });
    }
    update((prev) => ({
      ...prev,
      stock: prev.stock.map((row) =>
        row.sku === sku ? { ...row, onHand: Math.max(row.onHand + delta, row.reserved) } : row
      ),
    }));
    setHistory([
      `${new Date().toLocaleTimeString()} · ${sku} ${delta > 0 ? `+${delta}` : delta} (${reason})`,
      ...history,
    ]);
  }

  function addSku(e: React.FormEvent) {
    e.preventDefault();
    const sku = newSku.trim().toUpperCase();
    if (!sku) return;
    update((prev) => ({
      ...prev,
      stock: [{ sku, warehouse: newWarehouse, onHand: newQty, reserved: 0, threshold: 5 }, ...prev.stock],
    }));
    setHistory([`${new Date().toLocaleTimeString()} · ${sku} +${newQty} (Opening Stock)`, ...history]);
    setNewSku("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Inventory &amp; Warehouses
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Available = Stock On Hand − Reserved Stock · Atomic select_for_update() locking.
          </p>
        </div>
        <Badge tone={liveItems !== null ? "success" : "warning"}>
          {liveItems !== null ? "LIVE INVENTORY DB (:8002)" : "LOCAL PREVIEW (Start :8002)"}
        </Badge>
      </div>

      <form onSubmit={addSku} className="flex flex-col gap-2 border border-black/10 bg-white p-4 sm:flex-row">
        <input value={newSku} onChange={(e) => setNewSku(e.target.value)} placeholder="Add SKU (e.g. GNS-BLK-XL)" className="flex-1 border border-black/20 px-3 py-2 font-mono text-xs uppercase" />
        <select value={newWarehouse} onChange={(e) => setNewWarehouse(e.target.value)} className="border border-black/20 px-3 py-2 text-xs">
          <option value="BOM-01">BOM-01</option>
          <option value="LON-01">LON-01</option>
        </select>
        <input type="number" min={0} value={newQty} onChange={(e) => setNewQty(Number(e.target.value) || 0)} className="w-24 border border-black/20 px-3 py-2 text-xs" />
        <Button type="submit"><Plus className="h-3.5 w-3.5" /> Add SKU</Button>
      </form>

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3">On Hand</th>
              <th className="px-4 py-3">Reserved</th>
              <th className="px-4 py-3">Available</th>
              <th className="px-4 py-3">Alert</th>
              <th className="px-4 py-3 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {data.stock.map((row) => {
              const available = row.onHand - row.reserved;
              const low = available <= row.threshold;
              return (
                <tr key={`${row.sku}-${row.warehouse}`}>
                  <td className="px-4 py-3 font-mono font-bold">{row.sku}</td>
                  <td className="px-4 py-3 font-mono">{row.warehouse}</td>
                  <td className="px-4 py-3">{row.onHand}</td>
                  <td className="px-4 py-3">{row.reserved}</td>
                  <td className="px-4 py-3 font-bold">{available}</td>
                  <td className="px-4 py-3"><Badge tone={low ? "warning" : "success"}>{low ? "LOW" : "HEALTHY"}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button variant="outline" className="px-2 py-1" onClick={() => adjust(row.sku, -1, "Manual Audit")}>
                        <Minus className="h-3 w-3" />
                      </Button>
                      <Button variant="outline" className="px-2 py-1" onClick={() => adjust(row.sku, 5, "Restock")}>
                        <Plus className="h-3 w-3" /> 5
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="border border-black/10 bg-white p-5">
        <h2 className="text-xs font-black uppercase tracking-[0.16em]">Movement Audit Trail</h2>
        <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-neutral-700">
          {history.map((h, i) => <li key={i}>{h}</li>)}
        </ul>
      </section>
    </div>
  );
}
