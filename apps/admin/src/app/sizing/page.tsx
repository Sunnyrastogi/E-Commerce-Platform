"use client";

import { convertMeasurement } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { Plus } from "lucide-react";
import { useState } from "react";

export default function SizingAdminPage() {
  const [unit, setUnit] = useState<"IN" | "CM">("IN");
  const [rows, setRows] = useState([
    { size: "XS", chest: 40, shoulder: 19.5, length: 27 },
    { size: "S", chest: 42, shoulder: 20.5, length: 28 },
    { size: "M", chest: 44, shoulder: 21.5, length: 29 },
    { size: "L", chest: 46, shoulder: 22.5, length: 30 },
    { size: "XL", chest: 48, shoulder: 23.5, length: 31 },
  ]);
  const [newSize, setNewSize] = useState("");
  const [newChest, setNewChest] = useState("50");

  function addRow(e: React.FormEvent) {
    e.preventDefault();
    if (!newSize.trim()) return;
    setRows([
      ...rows,
      { size: newSize.toUpperCase(), chest: Number(newChest) || 50, shoulder: 24.5, length: 31.5 },
    ]);
    setNewSize("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Size Templates &amp; Charts
          </h1>
          <p className="mt-1 text-xs text-neutral-600">
            Zero hardcoded sizes · Reusable templates copy safely onto individual products.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setUnit("IN")}
            className={`px-3 py-1.5 text-xs font-bold uppercase ${unit === "IN" ? "bg-[#0E0E10] text-white" : "border border-black/20 bg-white"}`}
          >
            Inches (IN)
          </button>
          <button
            type="button"
            onClick={() => setUnit("CM")}
            className={`px-3 py-1.5 text-xs font-bold uppercase ${unit === "CM" ? "bg-[#0E0E10] text-white" : "border border-black/20 bg-white"}`}
          >
            Centimetres (CM)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { name: "Alpha Apparel", kind: "ALPHA", vals: "XXS–5XL" },
          { name: "Numeric Waist", kind: "NUMERIC", vals: "26–44" },
          { name: "Footwear (UK/US/EU)", kind: "FOOTWEAR", vals: "UK 6–12" },
          { name: "One / Free Size", kind: "ONE_SIZE", vals: "One Size" },
        ].map((t) => (
          <div key={t.name} className="border border-black/10 bg-white p-4">
            <Badge tone="accent">{t.kind}</Badge>
            <p className="mt-2 text-sm font-black">{t.name}</p>
            <p className="mt-1 font-mono text-xs text-neutral-600">{t.vals}</p>
          </div>
        ))}
      </div>

      <div className="border border-black/10 bg-white p-5">
        <h2 className="text-xs font-black uppercase tracking-[0.16em]">
          Interactive Chart: Oversized Tops Guide ({unit})
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
              <tr>
                <th className="px-4 py-2.5">Size</th>
                <th className="px-4 py-2.5">Chest ({unit})</th>
                <th className="px-4 py-2.5">Shoulder ({unit})</th>
                <th className="px-4 py-2.5">Length ({unit})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {rows.map((r) => (
                <tr key={r.size}>
                  <td className="px-4 py-2.5 font-bold">{r.size}</td>
                  <td className="px-4 py-2.5">{convertMeasurement(r.chest, "IN", unit)}</td>
                  <td className="px-4 py-2.5">{convertMeasurement(r.shoulder, "IN", unit)}</td>
                  <td className="px-4 py-2.5">{convertMeasurement(r.length, "IN", unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={addRow} className="mt-4 flex flex-wrap gap-2">
          <input value={newSize} onChange={(e) => setNewSize(e.target.value)} placeholder="Size (e.g. XXL)" className="border border-black/20 px-3 py-2 text-xs" />
          <input value={newChest} onChange={(e) => setNewChest(e.target.value)} placeholder="Chest (IN)" type="number" className="w-28 border border-black/20 px-3 py-2 text-xs" />
          <Button type="submit" className="py-2"><Plus className="h-3.5 w-3.5" /> Add Row</Button>
        </form>
      </div>
    </div>
  );
}
