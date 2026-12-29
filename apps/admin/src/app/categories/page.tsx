"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAdminData } from "@/lib/adminStore";
import { apiRequest } from "@/lib/serviceApi";

export default function AdminCategoriesPage() {
  const { data, update } = useAdminData();
  const [newName, setNewName] = useState("");
  const [parent, setParent] = useState("Unisex");
  const [liveMode, setLiveMode] = useState(false);

  useEffect(() => {
    apiRequest<Array<{ id: string; name: string; slug: string; parent_slug: string | null; is_active: boolean }>>(
      `${SERVICE_URLS.catalog}/catalog/categories/`
    ).then((res) => {
      if (res.ok && res.data.length > 0) {
        setLiveMode(true);
        update((prev) => ({
          ...prev,
          categories: res.data.map((c) => ({
            id: c.id,
            name: c.name,
            slug: c.slug,
            parent: c.parent_slug ?? "Root",
            active: c.is_active,
          })),
        }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const slug = newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const res = await apiRequest<{ id: string }>(`${SERVICE_URLS.catalog}/admin/catalog/categories/`, {
      method: "POST",
      body: { name: newName.trim(), slug, is_active: true },
    });
    update((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          id: res.ok ? res.data.id : `cat-${Date.now()}`,
          name: newName.trim(),
          slug,
          parent,
          active: true,
        },
      ],
    }));
    setNewName("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
          Categories &amp; Collections
        </h1>
        <Badge tone={liveMode ? "success" : "warning"}>
          {liveMode ? "LIVE CATALOG DB (:8001)" : "LOCAL PREVIEW"}
        </Badge>
      </div>

      <form onSubmit={addCategory} className="flex flex-col gap-3 border border-black/10 bg-white p-4 sm:flex-row">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name (e.g. Bomber Jackets)"
          className="flex-1 border border-black/20 px-3 py-2 text-xs"
        />
        <select value={parent} onChange={(e) => setParent(e.target.value)} className="border border-black/20 px-3 py-2 text-xs">
          <option value="Root">Root</option>
          <option value="Men">Men</option>
          <option value="Women">Women</option>
          <option value="Unisex">Unisex</option>
        </select>
        <Button type="submit"><Plus className="h-3.5 w-3.5" /> Add Category</Button>
      </form>

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Slug</th>
              <th className="px-4 py-3">Parent</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {data.categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-semibold">{c.name}</td>
                <td className="px-4 py-3 font-mono text-neutral-500">{c.slug}</td>
                <td className="px-4 py-3">{c.parent}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`${SERVICE_URLS.catalog}/admin/catalog/categories/${c.id}/`, {
                        method: "PATCH",
                        body: { is_active: !c.active },
                      });
                      update((prev) => ({
                        ...prev,
                        categories: prev.categories.map((x) =>
                          x.id === c.id ? { ...x, active: !x.active } : x
                        ),
                      }));
                    }}
                  >
                    <Badge tone={c.active ? "success" : "neutral"}>
                      {c.active ? "ACTIVE" : "HIDDEN"}
                    </Badge>
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`${SERVICE_URLS.catalog}/admin/catalog/categories/${c.id}/`, {
                        method: "DELETE",
                      });
                      update((prev) => ({
                        ...prev,
                        categories: prev.categories.filter((x) => x.id !== c.id),
                      }));
                    }}
                    aria-label={`Delete ${c.name}`}
                    className="p-1 text-neutral-400 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
