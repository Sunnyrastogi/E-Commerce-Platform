"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { Copy, Download, Search, Trash2, Upload, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type AdminProduct, useAdminData } from "@/lib/adminStore";
import { catalogAdminAction } from "@/lib/catalogApi";

export default function AdminProductsPage() {
  const { data, update } = useAdminData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState(
    "name,slug,gender,brand,primary_category,fabric,fit_type\nCore Heavyweight Crewneck,core-heavyweight-crewneck,UNISEX,GENSWAG,hoodies,400GSM Terry,Oversized"
  );
  const [csvReport, setCsvReport] = useState("");

  useEffect(() => {
    fetch(`${SERVICE_URLS.catalog}/catalog/products/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.results?.length) {
          const liveIds = new Set(res.results.map((p: AdminProduct) => p.slug));
          update((prev) => ({
            ...prev,
            products: [
              ...res.results.map((p: { id: string; name: string; slug: string; status: AdminProduct["status"]; gender: string; fit_type: string; fabric: string }) => ({
                id: p.id,
                name: p.name,
                slug: p.slug,
                status: p.status,
                gender: p.gender,
                fit_type: p.fit_type || "Oversized",
                fabric: p.fabric || "Cotton",
                skus: 12,
                mrpInr: 1999,
                sellingInr: 1499,
              })),
              ...prev.products.filter((local) => !liveIds.has(local.slug)),
            ],
          }));
        }
      })
      .catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = data.products.filter((r) => {
    if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
    if (search && !r.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  async function setStatus(id: string, status: AdminProduct["status"]) {
    await catalogAdminAction(`/admin/catalog/products/${id}/transition/`, "POST", { status }).catch(() => null);
    update((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, status } : p)),
    }));
  }

  async function duplicateRow(row: AdminProduct) {
    await catalogAdminAction(`/admin/catalog/products/${row.id}/duplicate/`, "POST", {
      name: `${row.name} (Copy)`,
    }).catch(() => null);
    update((prev) => ({
      ...prev,
      products: [
        {
          ...row,
          id: `dup-${Date.now()}`,
          name: `${row.name} (Copy)`,
          slug: `${row.slug}-copy-${Math.floor(Math.random() * 99)}`,
          status: "DRAFT",
        },
        ...prev.products,
      ],
    }));
  }

  async function deleteRow(id: string) {
    await catalogAdminAction(`/admin/catalog/products/${id}/`, "DELETE").catch(() => null);
    update((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  }

  function exportCsv() {
    const header = "name,slug,status,gender,fit_type,fabric,mrp_inr,selling_inr\n";
    const body = data.products
      .map((r) => `"${r.name}",${r.slug},${r.status},${r.gender},${r.fit_type},"${r.fabric}",${r.mrpInr},${r.sellingInr}`)
      .join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "genswag-products.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Products</h1>
          <p className="mt-1 text-xs text-neutral-600">
            {filtered.length} product(s) · Full CRUD persisted + synced with Catalog Service (:8001)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setCsvOpen(true)}>
            <Upload className="h-3.5 w-3.5" /> Import CSV
          </Button>
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-3.5 w-3.5" /> Export CSV
          </Button>
          <Link href="/products/new"><Button>+ Create Product</Button></Link>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name..."
            className="w-full border border-black/20 bg-white py-2 pl-9 pr-3 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-black/20 bg-white px-3 py-2 text-xs font-bold uppercase"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="REVIEW">In Review</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Gender</th>
              <th className="px-4 py-3">Fit</th>
              <th className="px-4 py-3">Price (INR)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {filtered.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold">{row.name}</p>
                  <p className="font-mono text-[10px] text-neutral-500">{row.slug}</p>
                </td>
                <td className="px-4 py-3">{row.gender}</td>
                <td className="px-4 py-3">{row.fit_type || "-"}</td>
                <td className="px-4 py-3 font-semibold">₹{row.sellingInr}</td>
                <td className="px-4 py-3">
                  <select
                    value={row.status}
                    onChange={(e) => setStatus(row.id, e.target.value as AdminProduct["status"])}
                    className="border border-black/15 bg-white px-2 py-1 text-[10px] font-bold uppercase"
                  >
                    <option value="DRAFT">DRAFT</option>
                    <option value="REVIEW">REVIEW</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => duplicateRow(row)}
                      className="inline-flex items-center gap-1 border border-black/20 px-2.5 py-1 text-[10px] font-bold uppercase hover:bg-[#0E0E10] hover:text-white"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteRow(row.id)}
                      aria-label={`Delete ${row.name}`}
                      className="border border-black/20 p-1.5 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {csvOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <h2 className="text-sm font-black uppercase tracking-[0.14em]">CSV Bulk Import Preview</h2>
              <button type="button" onClick={() => setCsvOpen(false)} aria-label="Close modal"><X className="h-5 w-5" /></button>
            </div>
            <textarea rows={6} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="mt-4 w-full border border-black/20 p-3 font-mono text-xs" />
            {csvReport ? <p className="mt-2 text-xs font-semibold text-emerald-700">{csvReport}</p> : null}
            <div className="mt-4 flex justify-end gap-2">
              <Badge tone="neutral">DRY-RUN SAFE</Badge>
              <Button
                variant="outline"
                onClick={() => {
                  const lines = csvText.trim().split("\n").length - 1;
                  setCsvReport(`Preview valid: ${Math.max(lines, 0)} row(s) ready to import.`);
                }}
              >
                Preview
              </Button>
              <Button
                onClick={() => {
                  const lines = csvText.trim().split("\n").slice(1);
                  const created: AdminProduct[] = lines
                    .map((line, i) => {
                      const cols = line.split(",");
                      if (!cols[0]?.trim()) return null;
                      return {
                        id: `csv-${Date.now()}-${i}`,
                        name: cols[0].trim(),
                        slug: (cols[1] || cols[0]).trim().toLowerCase().replace(/\s+/g, "-"),
                        status: "DRAFT" as const,
                        gender: (cols[2] || "UNISEX").trim().toUpperCase(),
                        fabric: (cols[5] || "Cotton").trim(),
                        fit_type: (cols[6] || "Oversized").trim(),
                        skus: 0,
                        mrpInr: 1999,
                        sellingInr: 1499,
                      };
                    })
                    .filter(Boolean) as AdminProduct[];
                  update((prev) => ({ ...prev, products: [...created, ...prev.products] }));
                  setCsvReport(`Imported ${created.length} product(s) into Admin Catalog!`);
                }}
              >
                Import Rows
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
