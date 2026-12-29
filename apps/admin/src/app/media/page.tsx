"use client";

import { Badge, Button } from "@kinetik/ui";
import { Star, Trash2, UploadCloud } from "lucide-react";
import { useState } from "react";

interface MediaAsset {
  id: string;
  key: string;
  product: string;
  role: string;
  type: "IMAGE" | "VIDEO";
  status: "READY" | "PENDING";
  primary: boolean;
}

export default function MediaLibraryPage() {
  const [assets, setAssets] = useState<MediaAsset[]>([
    { id: "m1", key: "catalog/products/monolith/front.jpg", product: "Monolith 280GSM Tee", role: "FRONT", type: "IMAGE", status: "READY", primary: true },
    { id: "m2", key: "catalog/products/monolith/editorial.jpg", product: "Monolith 280GSM Tee", role: "MODEL", type: "IMAGE", status: "READY", primary: false },
    { id: "m3", key: "catalog/products/hoodie/ash-front.jpg", product: "Boxy Loopback Hoodie", role: "FRONT", type: "IMAGE", status: "READY", primary: true },
    { id: "m4", key: "catalog/products/sneaker/360.mp4", product: "Apex Low Court Sneaker", role: "VIDEO", type: "VIDEO", status: "READY", primary: false },
  ]);
  const [notice, setNotice] = useState("");

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const added: MediaAsset[] = files.map((f, i) => ({
      id: `up-${Date.now()}-${i}`,
      key: `catalog/products/pending/${f.name.toLowerCase().replace(/\s+/g, "-")}`,
      product: "Unassigned Draft",
      role: f.type.startsWith("video/") ? "VIDEO" : "FRONT",
      type: f.type.startsWith("video/") ? "VIDEO" : "IMAGE",
      status: "PENDING",
      primary: false,
    }));
    setAssets([...added, ...assets]);
    setNotice(
      `Queued ${added.length} asset(s). Production upload executes via presigned PUT URL from POST /api/v1/admin/catalog/products/{id}/media/presign/.`
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Media Library</h1>
        <p className="mt-1 text-xs text-neutral-600">
          Object keys stored in PostgreSQL · Assets delivered via AWS S3 / LocalStack + CloudFront CDN.
        </p>
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-black/25 bg-white p-10 text-center transition hover:border-[#0E0E10]">
        <UploadCloud className="h-8 w-8 text-neutral-500" />
        <span className="mt-3 text-xs font-bold uppercase tracking-[0.14em]">
          Drop product images/videos or click to select
        </span>
        <span className="mt-1 text-[11px] text-neutral-500">
          WEBP, JPG, PNG, AVIF (max 10MB) · MP4, WEBM (max 100MB)
        </span>
        <input type="file" multiple accept="image/*,video/*" onChange={handleFileInput} className="hidden" />
      </label>

      {notice ? <p className="text-xs font-semibold text-emerald-700">{notice}</p> : null}

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
            <tr>
              <th className="px-4 py-3">Object Key</th>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {assets.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-3 font-mono text-[11px]">{a.key}</td>
                <td className="px-4 py-3">{a.product}</td>
                <td className="px-4 py-3"><Badge tone="neutral">{a.role}</Badge></td>
                <td className="px-4 py-3"><Badge tone={a.status === "READY" ? "success" : "warning"}>{a.status}</Badge></td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <Button
                      variant={a.primary ? "secondary" : "outline"}
                      className="px-2.5 py-1 text-[10px]"
                      onClick={() =>
                        setAssets(assets.map((x) => ({ ...x, primary: x.id === a.id })))
                      }
                    >
                      <Star className="h-3 w-3" /> {a.primary ? "Primary" : "Set Primary"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setAssets(assets.filter((x) => x.id !== a.id))}
                      aria-label="Delete media"
                      className="p-1.5 text-neutral-400 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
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
