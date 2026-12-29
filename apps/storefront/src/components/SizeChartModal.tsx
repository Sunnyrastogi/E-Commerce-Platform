"use client";

import type { ResolvedSizeChart } from "@kinetik/frontend-types";
import { convertMeasurement } from "@kinetik/frontend-utils";
import { X } from "lucide-react";
import { useState } from "react";

export function SizeChartModal({
  chart,
  onClose,
}: {
  chart: ResolvedSizeChart;
  onClose: () => void;
}) {
  const [unit, setUnit] = useState<"IN" | "CM">(chart.unit);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-2xl bg-[#F8F7F4] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-black/10 pb-4">
          <div>
            <h3 className="text-sm font-black uppercase tracking-[0.16em]">{chart.name}</h3>
            {chart.fit_guidance ? (
              <p className="mt-1 text-xs text-neutral-600">{chart.fit_guidance}</p>
            ) : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Close size guide" className="p-1">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUnit("IN")}
            className={`px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${
              unit === "IN" ? "bg-[#0E0E10] text-white" : "border border-black/20"
            }`}
          >
            Inches (IN)
          </button>
          <button
            type="button"
            onClick={() => setUnit("CM")}
            className={`px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] ${
              unit === "CM" ? "bg-[#0E0E10] text-white" : "border border-black/20"
            }`}
          >
            Centimetres (CM)
          </button>
        </div>

        <div className="mt-4 overflow-x-auto border border-black/10 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
              <tr>
                <th className="px-4 py-3">Size</th>
                {chart.columns.map((col) => (
                  <th key={col.key} className="px-4 py-3">
                    {col.label} ({unit})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/10">
              {chart.rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-bold">{row.size_label}</td>
                  {chart.columns.map((col) => {
                    const val = row.measurements[col.key];
                    return (
                      <td key={col.key} className="px-4 py-3">
                        {typeof val === "number"
                          ? convertMeasurement(val, chart.base_unit, unit)
                          : "-"}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {chart.measurement_notes ? (
          <p className="mt-3 text-[11px] text-neutral-500">{chart.measurement_notes}</p>
        ) : null}
      </div>
    </div>
  );
}
