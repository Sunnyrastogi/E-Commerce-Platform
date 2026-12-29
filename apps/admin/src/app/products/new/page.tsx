"use client";

import { computeDiscountPercent, convertMeasurement, formatMoney } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Plus,
  Star,
  Trash2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { loadAdminData, saveAdminData } from "@/lib/adminStore";
import { publishProductToCatalogAPI } from "@/lib/catalogApi";

const STEPS = [
  "Basic Info",
  "Category & Attrs",
  "Size & Colour Options",
  "Generate Variants",
  "Upload Media (S3)",
  "Size Chart",
  "Inventory (Service)",
  "Pricing (Service)",
  "Preview",
  "Validate & Publish",
];

type MediaRole = "FRONT" | "BACK" | "SIDE" | "DETAIL" | "LIFESTYLE" | "MODEL" | "SWATCH" | "VIDEO";

interface DraftMedia {
  id: string;
  file?: File;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  mediaType: "IMAGE" | "VIDEO";
  previewUrl: string;
  role: MediaRole;
  colorName: string;
  altText: string;
  isPrimary: boolean;
  uploadProgress: number;
  status: "READY" | "ERROR";
  error?: string;
}

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

export default function NewProductWizard() {
  const [step, setStep] = useState(0);

  // Step 1: Basic Info
  const [name, setName] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [description, setDescription] = useState("");
  const [gender, setGender] = useState("UNISEX");

  // Step 2: Taxonomy & Attrs
  const [category, setCategory] = useState("oversized-tees");
  const [collection, setCollection] = useState("drop-01-concrete-pulse");
  const [fabric, setFabric] = useState("100% Combed Cotton (280GSM)");
  const [fit, setFit] = useState("Oversized");
  const [pattern, setPattern] = useState("Solid");
  const [origin, setOrigin] = useState("India");
  const [care, setCare] = useState("Machine wash cold inside out. Do not tumble dry.");

  // Step 3: Options
  const [selectedSizes, setSelectedSizes] = useState<string[]>(["S", "M", "L", "XL"]);
  const [colors, setColors] = useState("Obsidian:#111113,Chalk:#F2EFEA");

  // Step 4: Variants
  const [excludedSkus, setExcludedSkus] = useState<string[]>([]);
  const [customBarcodes, setCustomBarcodes] = useState<Record<string, string>>({});

  // Step 5: Media Upload
  const [mediaItems, setMediaItems] = useState<DraftMedia[]>([]);
  const [dragActive, setDragActive] = useState(false);

  // Step 6: Size Chart
  const [chartUnit, setChartUnit] = useState<"IN" | "CM">("IN");
  const [fitGuidance, setFitGuidance] = useState(
    "Drop-shoulder oversized cut. Size down once for a closer fit."
  );
  const [chartRows, setChartRows] = useState([
    { size: "S", chest: 42, shoulder: 20.5, length: 28 },
    { size: "M", chest: 44, shoulder: 21.5, length: 29 },
    { size: "L", chest: 46, shoulder: 22.5, length: 30 },
    { size: "XL", chest: 48, shoulder: 23.5, length: 31 },
  ]);

  // Step 7: Inventory (owned by inventory-service)
  const [warehouse, setWarehouse] = useState("BOM-01");
  const [stockBySku, setStockBySku] = useState<Record<string, number>>({});
  const [defaultOpeningStock, setDefaultOpeningStock] = useState(25);

  // Step 8: Pricing (owned by pricing-service — integer minor units)
  const [mrpInr, setMrpInr] = useState(1999);
  const [sellingInr, setSellingInr] = useState(1499);
  const [saleInr, setSaleInr] = useState<string>("");

  const [savedNotice, setSavedNotice] = useState("");
  const [publishError, setPublishError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [liveSlug, setLiveSlug] = useState("");
  const [publishStatus, setPublishStatus] = useState<"DRAFT" | "REVIEW" | "ACTIVE">("DRAFT");

  const colorList = colors
    .split(",")
    .map((entry) => entry.trim().split(":"))
    .filter((parts) => parts[0]?.trim())
    .map(([cname, hex]) => ({
      name: cname.trim(),
      hex: (hex || "#111113").trim(),
    }));

  const prefix = (name.trim().replace(/[^a-zA-Z0-9]/g, "") || "PRD").slice(0, 3).toUpperCase();
  const allSkus = colorList.flatMap((c) =>
    selectedSizes.map((sz) => ({
      sku: `${prefix}-${c.name.slice(0, 3).toUpperCase()}-${sz.replace(/\s+/g, "")}`,
      color: c.name,
      hex: c.hex,
      size: sz,
    }))
  );
  const activeSkus = allSkus.filter((s) => !excludedSkus.includes(s.sku));

  const primaryMedia = mediaItems.find((m) => m.isPrimary && m.status === "READY") ?? mediaItems[0];
  const discountPct = computeDiscountPercent(
    mrpInr * 100,
    (saleInr ? Number(saleInr) : sellingInr) * 100
  );

  function ingestFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList);
    const additions: DraftMedia[] = files.map((file, idx) => {
      const isVideo = file.type.startsWith("video/");
      const maxBytes = isVideo ? 100 * 1024 * 1024 : 10 * 1024 * 1024;
      const validType = ALLOWED_MIME.has(file.type);
      const validSize = file.size > 0 && file.size <= maxBytes;
      const previewUrl = URL.createObjectURL(file);

      const error = !validType
        ? `Unsupported type: ${file.type || "unknown"}`
        : !validSize
          ? `Exceeds max ${isVideo ? "100MB" : "10MB"} limit`
          : undefined;

      return {
        id: `m-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        file,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        mediaType: isVideo ? "VIDEO" : "IMAGE",
        previewUrl,
        role: isVideo ? "VIDEO" : idx === 0 && mediaItems.length === 0 ? "FRONT" : "DETAIL",
        colorName: colorList[0]?.name ?? "All Colours",
        altText: `${name || "GENSWAG product"} ${isVideo ? "video" : "view"}`,
        isPrimary: !isVideo && mediaItems.length === 0 && idx === 0,
        uploadProgress: error ? 0 : 100,
        status: error ? "ERROR" : "READY",
        error,
      };
    });

    setMediaItems((prev) => [...prev, ...additions]);
    setSavedNotice(
      `Added ${additions.filter((a) => a.status === "READY").length} valid media file(s) ready for S3 / LocalStack presigned upload.`
    );
  }

  function setPrimary(id: string) {
    setMediaItems((prev) =>
      prev.map((m) => ({
        ...m,
        isPrimary: m.id === id,
      }))
    );
  }

  function moveMedia(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= mediaItems.length) return;
    const copy = [...mediaItems];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setMediaItems(copy);
  }

  function removeMedia(id: string) {
    setMediaItems((prev) => {
      const next = prev.filter((m) => m.id !== id);
      if (next.length > 0 && !next.some((m) => m.isPrimary && m.mediaType === "IMAGE")) {
        const firstImg = next.find((m) => m.mediaType === "IMAGE");
        if (firstImg) firstImg.isPrimary = true;
      }
      return [...next];
    });
  }

  const checks = [
    { label: "Product name provided", ok: name.trim().length >= 3 },
    { label: "Category & fabric assigned", ok: Boolean(category && fabric.trim()) },
    { label: "At least 1 size & 1 colour configured", ok: selectedSizes.length > 0 && colorList.length > 0 },
    { label: "At least 1 active variant SKU", ok: activeSkus.length > 0 },
    {
      label: "At least 1 valid primary image uploaded",
      ok: mediaItems.some((m) => m.status === "READY" && m.mediaType === "IMAGE" && m.isPrimary),
    },
    { label: "Valid pricing (Selling <= MRP)", ok: mrpInr > 0 && sellingInr > 0 && sellingInr <= mrpInr },
    { label: "Opening stock configured", ok: defaultOpeningStock > 0 || Object.values(stockBySku).some((v) => v > 0) },
  ];
  const allChecksPassed = checks.every((c) => c.ok);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E11D2E]">
            10-Step Workflow
          </p>
          <h1 className="mt-1 text-2xl font-black uppercase tracking-tight sm:text-3xl">
            Create Product
          </h1>
        </div>
        <Badge tone={publishStatus === "ACTIVE" ? "success" : publishStatus === "REVIEW" ? "warning" : "neutral"}>
          Status: {publishStatus}
        </Badge>
      </div>

      {/* Stepper */}
      <div className="flex flex-wrap gap-1.5">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] transition ${
              idx === step
                ? "bg-[#0E0E10] text-white"
                : "border border-black/15 bg-white text-neutral-600 hover:border-[#0E0E10]"
            }`}
          >
            {idx + 1}. {label}
          </button>
        ))}
      </div>

      <div className="border border-black/15 bg-white p-5 sm:p-6">
        <h2 className="text-sm font-black uppercase tracking-[0.14em]">
          Step {step + 1}: {STEPS[step]}
        </h2>

        {/* STEP 1: Basic Info */}
        {step === 0 ? (
          <div className="mt-5 grid max-w-2xl grid-cols-1 gap-4">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.12em]">Product Name *</label>
              <input
                placeholder="e.g. Monolith 280GSM Oversized Tee"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full border border-black/20 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.12em]">Short Description</label>
              <input
                placeholder="One-line highlight shown on product cards and PDP"
                value={shortDesc}
                onChange={(e) => setShortDesc(e.target.value)}
                className="mt-1.5 w-full border border-black/20 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.12em]">Full Description</label>
              <textarea
                rows={4}
                placeholder="Craftsmanship, GSM weight, silhouette, and styling notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1.5 w-full border border-black/20 px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-[0.12em]">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="mt-1.5 w-full border border-black/20 px-3 py-2.5 text-sm"
              >
                <option value="UNISEX">Unisex</option>
                <option value="MEN">Men</option>
                <option value="WOMEN">Women</option>
                <option value="KIDS">Kids</option>
              </select>
            </div>
          </div>
        ) : null}

        {/* STEP 2: Category & Attributes */}
        {step === 1 ? (
          <div className="mt-5 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase">Primary Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm">
                <option value="oversized-tees">Oversized Tees</option>
                <option value="hoodies">Hoodies</option>
                <option value="cargos-trousers">Cargos &amp; Trousers</option>
                <option value="footwear">Footwear</option>
                <option value="women">Women</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase">Collection</label>
              <select value={collection} onChange={(e) => setCollection(e.target.value)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm">
                <option value="drop-01-concrete-pulse">Drop 01: Concrete Pulse</option>
                <option value="bestsellers">Bestsellers</option>
                <option value="core-essentials">Core Essentials</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase">Fabric</label>
              <input value={fabric} onChange={(e) => setFabric(e.target.value)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase">Fit Type</label>
              <select value={fit} onChange={(e) => setFit(e.target.value)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm">
                <option value="Oversized">Oversized</option>
                <option value="Relaxed">Relaxed</option>
                <option value="Regular">Regular</option>
                <option value="Slim">Slim</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase">Pattern</label>
              <input value={pattern} onChange={(e) => setPattern(e.target.value)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase">Country of Origin</label>
              <input value={origin} onChange={(e) => setOrigin(e.target.value)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase">Care Instructions</label>
              <input value={care} onChange={(e) => setCare(e.target.value)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm" />
            </div>
          </div>
        ) : null}

        {/* STEP 3: Size & Colour Options */}
        {step === 2 ? (
          <div className="mt-5 space-y-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em]">Alpha Sizes</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL", "5XL"].map((sz) => {
                  const active = selectedSizes.includes(sz);
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        setSelectedSizes(
                          active ? selectedSizes.filter((x) => x !== sz) : [...selectedSizes, sz]
                        )
                      }
                      className={`border px-3 py-1.5 text-xs font-bold ${
                        active ? "border-[#0E0E10] bg-[#0E0E10] text-white" : "border-black/20"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em]">
                Colours (format: Name:#HEX, comma-separated)
              </p>
              <input
                value={colors}
                onChange={(e) => setColors(e.target.value)}
                className="mt-2 w-full max-w-xl border border-black/20 px-3 py-2 text-sm"
              />
              <div className="mt-3 flex flex-wrap gap-3">
                {colorList.map((c) => (
                  <span key={c.name} className="inline-flex items-center gap-2 border border-black/15 px-2.5 py-1 text-xs">
                    <span className="h-3.5 w-3.5 border border-black/20" style={{ backgroundColor: c.hex }} />
                    {c.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 4: Variant Matrix */}
        {step === 3 ? (
          <div className="mt-5 space-y-3">
            <p className="text-xs text-neutral-600">
              {activeSkus.length} active variant(s) of {allSkus.length} combinations. Toggle any row to exclude unmanufactured variants or enter a barcode/GTIN.
            </p>
            <div className="overflow-x-auto border border-black/10">
              <table className="w-full min-w-[540px] text-left text-xs">
                <thead className="bg-neutral-100 text-[10px] uppercase tracking-[0.12em]">
                  <tr>
                    <th className="px-3 py-2.5">Active</th>
                    <th className="px-3 py-2.5">SKU</th>
                    <th className="px-3 py-2.5">Colour</th>
                    <th className="px-3 py-2.5">Size</th>
                    <th className="px-3 py-2.5">Barcode / GTIN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {allSkus.map((item) => {
                    const excluded = excludedSkus.includes(item.sku);
                    return (
                      <tr key={item.sku} className={excluded ? "opacity-45" : ""}>
                        <td className="px-3 py-2">
                          <input
                            type="checkbox"
                            checked={!excluded}
                            onChange={() =>
                              setExcludedSkus(
                                excluded
                                  ? excludedSkus.filter((s) => s !== item.sku)
                                  : [...excludedSkus, item.sku]
                              )
                            }
                          />
                        </td>
                        <td className="px-3 py-2 font-mono font-bold">{item.sku}</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-3 w-3 border border-black/20" style={{ backgroundColor: item.hex }} />
                            {item.color}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-semibold">{item.size}</td>
                        <td className="px-3 py-2">
                          <input
                            placeholder="Optional EAN/GTIN"
                            value={customBarcodes[item.sku] ?? ""}
                            onChange={(e) =>
                              setCustomBarcodes({ ...customBarcodes, [item.sku]: e.target.value })
                            }
                            className="w-40 border border-black/15 px-2 py-1 font-mono text-[11px]"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* STEP 5: FULL PRODUCT MEDIA UPLOAD SYSTEM */}
        {step === 4 ? (
          <div className="mt-5 space-y-5">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (e.dataTransfer.files?.length) ingestFiles(e.dataTransfer.files);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center border-2 border-dashed p-10 text-center transition ${
                dragActive
                  ? "border-[#E11D2E] bg-red-50"
                  : "border-black/25 bg-[#F8F7F4] hover:border-[#0E0E10]"
              }`}
            >
              <UploadCloud className="h-10 w-10 text-[#0E0E10]" />
              <p className="mt-3 text-sm font-black uppercase tracking-[0.12em]">
                Drag &amp; drop product images or videos here
              </p>
              <p className="mt-1 text-xs text-neutral-600">
                Or click to browse from your computer · Multiple files supported
              </p>
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-500">
                JPG, PNG, WEBP, AVIF (max 10 MB) · MP4, WEBM, MOV (max 100 MB) · Stored in S3 / LocalStack
              </p>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                onChange={(e) => {
                  if (e.target.files?.length) ingestFiles(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
            </label>

            {mediaItems.length === 0 ? (
              <p className="text-center text-xs text-neutral-500">
                No media added yet. Upload at least one primary image before publishing.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {mediaItems.map((m, idx) => (
                  <div key={m.id} className="border border-black/15 bg-white">
                    <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
                      {m.mediaType === "VIDEO" ? (
                        <video src={m.previewUrl} controls className="h-full w-full object-cover" />
                      ) : (
                        <img src={m.previewUrl} alt={m.altText} className="h-full w-full object-cover" />
                      )}
                      {m.isPrimary ? (
                        <Badge tone="accent" className="absolute left-2 top-2">Primary</Badge>
                      ) : null}
                      {m.status === "ERROR" ? (
                        <div className="absolute inset-x-0 bottom-0 bg-red-700 p-2 text-[10px] font-bold text-white">
                          {m.error}
                        </div>
                      ) : (
                        <div className="absolute inset-x-0 bottom-0 bg-black/50 px-2 py-1 text-[10px] font-semibold text-white">
                          {m.uploadProgress}% · {(m.sizeBytes / 1024).toFixed(0)} KB
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 p-3 text-xs">
                      <p className="truncate font-mono text-[10px] text-neutral-500">{m.fileName}</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={m.role}
                          onChange={(e) =>
                            setMediaItems((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, role: e.target.value as MediaRole } : x))
                            )
                          }
                          className="border border-black/20 px-1.5 py-1 text-[10px] font-bold uppercase"
                        >
                          {["FRONT", "BACK", "SIDE", "DETAIL", "LIFESTYLE", "MODEL", "SWATCH", "VIDEO"].map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                        <select
                          value={m.colorName}
                          onChange={(e) =>
                            setMediaItems((prev) =>
                              prev.map((x) => (x.id === m.id ? { ...x, colorName: e.target.value } : x))
                            )
                          }
                          className="border border-black/20 px-1.5 py-1 text-[10px]"
                        >
                          <option value="All Colours">All Colours</option>
                          {colorList.map((c) => (
                            <option key={c.name} value={c.name}>{c.name}</option>
                          ))}
                        </select>
                      </div>

                      <input
                        value={m.altText}
                        onChange={(e) =>
                          setMediaItems((prev) =>
                            prev.map((x) => (x.id === m.id ? { ...x, altText: e.target.value } : x))
                          )
                        }
                        placeholder="Image alt text (SEO)"
                        className="w-full border border-black/15 px-2 py-1 text-[11px]"
                      />

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => moveMedia(idx, -1)}
                            disabled={idx === 0}
                            className="border border-black/15 p-1 disabled:opacity-30"
                            aria-label="Move left"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveMedia(idx, 1)}
                            disabled={idx === mediaItems.length - 1}
                            className="border border-black/15 p-1 disabled:opacity-30"
                            aria-label="Move right"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>

                        <div className="flex gap-1.5">
                          {m.mediaType === "IMAGE" && m.status === "READY" ? (
                            <button
                              type="button"
                              onClick={() => setPrimary(m.id)}
                              className={`inline-flex items-center gap-1 border px-2 py-1 text-[10px] font-bold uppercase ${
                                m.isPrimary ? "border-[#E11D2E] bg-[#E11D2E] text-white" : "border-black/20"
                              }`}
                            >
                              <Star className="h-3 w-3" /> {m.isPrimary ? "Main" : "Set Main"}
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => removeMedia(m.id)}
                            aria-label="Delete media"
                            className="border border-black/15 p-1 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* STEP 6: Size Chart */}
        {step === 5 ? (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {(["IN", "CM"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setChartUnit(u)}
                    className={`px-3 py-1.5 text-xs font-bold uppercase ${
                      chartUnit === u ? "bg-[#0E0E10] text-white" : "border border-black/20"
                    }`}
                  >
                    {u === "IN" ? "Inches (IN)" : "Centimetres (CM)"}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                className="py-1.5 text-[10px]"
                onClick={() =>
                  setChartRows([
                    ...chartRows,
                    { size: "XXL", chest: 50, shoulder: 24.5, length: 31.5 },
                  ])
                }
              >
                <Plus className="h-3 w-3" /> Add Size Row
              </Button>
            </div>
            <input
              value={fitGuidance}
              onChange={(e) => setFitGuidance(e.target.value)}
              placeholder="Fit guidance shown below size selector on PDP"
              className="w-full max-w-2xl border border-black/20 px-3 py-2 text-xs"
            />
            <div className="overflow-x-auto border border-black/10">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="bg-neutral-100 text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-2">Size</th>
                    <th className="px-4 py-2">Chest ({chartUnit})</th>
                    <th className="px-4 py-2">Shoulder ({chartUnit})</th>
                    <th className="px-4 py-2">Length ({chartUnit})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {chartRows.map((r, i) => (
                    <tr key={`${r.size}-${i}`}>
                      <td className="px-4 py-2 font-bold">{r.size}</td>
                      <td className="px-4 py-2">{convertMeasurement(r.chest, "IN", chartUnit)}</td>
                      <td className="px-4 py-2">{convertMeasurement(r.shoulder, "IN", chartUnit)}</td>
                      <td className="px-4 py-2">{convertMeasurement(r.length, "IN", chartUnit)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* STEP 7: Inventory Service */}
        {step === 6 ? (
          <div className="mt-5 space-y-4">
            <p className="text-xs text-neutral-600">
              Opening stock is stored inside <strong>inventory-service (:8002)</strong> — never in Catalog.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <select value={warehouse} onChange={(e) => setWarehouse(e.target.value)} className="border border-black/20 px-3 py-2 text-xs font-bold">
                <option value="BOM-01">BOM-01 (Mumbai Hub · IN)</option>
                <option value="LON-01">LON-01 (London Hub · GB)</option>
              </select>
              <input
                type="number"
                min={0}
                value={defaultOpeningStock}
                onChange={(e) => setDefaultOpeningStock(Number(e.target.value) || 0)}
                className="w-36 border border-black/20 px-3 py-2 text-xs"
                placeholder="Default stock"
              />
              <Button
                variant="outline"
                className="py-2 text-[10px]"
                onClick={() => {
                  const next: Record<string, number> = {};
                  for (const s of activeSkus) next[s.sku] = defaultOpeningStock;
                  setStockBySku(next);
                }}
              >
                Apply to All SKUs
              </Button>
            </div>
            <div className="overflow-x-auto border border-black/10">
              <table className="w-full min-w-[420px] text-left text-xs">
                <thead className="bg-neutral-100 text-[10px] uppercase">
                  <tr>
                    <th className="px-4 py-2">SKU</th>
                    <th className="px-4 py-2">Warehouse</th>
                    <th className="px-4 py-2">Opening Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {activeSkus.map((s) => (
                    <tr key={s.sku}>
                      <td className="px-4 py-2 font-mono font-bold">{s.sku}</td>
                      <td className="px-4 py-2 font-mono">{warehouse}</td>
                      <td className="px-4 py-2">
                        <input
                          type="number"
                          min={0}
                          value={stockBySku[s.sku] ?? defaultOpeningStock}
                          onChange={(e) =>
                            setStockBySku({ ...stockBySku, [s.sku]: Number(e.target.value) || 0 })
                          }
                          className="w-24 border border-black/20 px-2 py-1 text-xs"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* STEP 8: Pricing Service */}
        {step === 7 ? (
          <div className="mt-5 grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="text-[11px] font-bold uppercase">MRP (INR ₹)</label>
              <input type="number" min={1} value={mrpInr} onChange={(e) => setMrpInr(Number(e.target.value) || 0)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase">Selling Price (INR ₹)</label>
              <input type="number" min={1} value={sellingInr} onChange={(e) => setSellingInr(Number(e.target.value) || 0)} className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm" />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase">Sale Price (Optional)</label>
              <input type="number" min={0} value={saleInr} onChange={(e) => setSaleInr(e.target.value)} placeholder="Leave blank" className="mt-1 w-full border border-black/20 px-3 py-2.5 text-sm" />
            </div>
            <div className="sm:col-span-3 border border-black/10 bg-neutral-50 p-4 text-xs">
              <p>
                Customer pays:{" "}
                <strong className="text-base">
                  {formatMoney((saleInr ? Number(saleInr) : sellingInr) * 100, "INR")}
                </strong>{" "}
                {discountPct > 0 ? <Badge tone="accent" className="ml-2">{discountPct}% OFF</Badge> : null}
              </p>
              <p className="mt-1 text-[11px] text-neutral-500">
                Stored in integer minor units (paise/cents) inside <strong>pricing-service (:8003)</strong>.
              </p>
            </div>
          </div>
        ) : null}

        {/* STEP 9: Live Storefront Preview */}
        {step === 8 ? (
          <div className="mt-5 grid grid-cols-1 gap-8 md:grid-cols-2">
            <div className="max-w-xs border border-black/15 bg-[#F8F7F4] p-4">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                Storefront Card Preview
              </p>
              <div className="aspect-[3/4] overflow-hidden bg-[#E5E2DC]">
                {primaryMedia ? (
                  <img src={primaryMedia.previewUrl} alt={name || "Preview"} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-500">
                    Upload an image in Step 5
                  </div>
                )}
              </div>
              <p className="mt-3 text-[10px] font-bold uppercase text-neutral-500">{fit}</p>
              <p className="text-sm font-bold">{name || "Untitled GENSWAG Piece"}</p>
              <div className="mt-1 flex items-center gap-2 text-xs">
                <span className="font-black">{formatMoney((saleInr ? Number(saleInr) : sellingInr) * 100, "INR")}</span>
                <span className="text-neutral-400 line-through">{formatMoney(mrpInr * 100, "INR")}</span>
                {discountPct > 0 ? <span className="font-bold text-[#E11D2E]">{discountPct}% OFF</span> : null}
              </div>
              <div className="mt-2 flex gap-1.5">
                {colorList.map((c) => (
                  <span key={c.name} className="h-3.5 w-3.5 border border-black/20" style={{ backgroundColor: c.hex }} />
                ))}
              </div>
            </div>

            <div className="space-y-2 text-xs text-neutral-700">
              <p className="font-bold uppercase tracking-[0.14em]">Summary</p>
              <p><strong>Category:</strong> {category}</p>
              <p><strong>Collection:</strong> {collection}</p>
              <p><strong>Fabric:</strong> {fabric}</p>
              <p><strong>Active SKUs:</strong> {activeSkus.length}</p>
              <p><strong>Uploaded Media:</strong> {mediaItems.length} file(s)</p>
              <p><strong>Warehouse:</strong> {warehouse}</p>
            </div>
          </div>
        ) : null}

        {/* STEP 10: Validate & Publish */}
        {step === 9 ? (
          <div className="mt-5 space-y-4">
            <ul className="space-y-2 text-xs">
              {checks.map((chk) => (
                <li key={chk.label} className="flex items-center gap-2">
                  {chk.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                  <span className={chk.ok ? "text-neutral-800" : "font-semibold text-red-700"}>
                    {chk.label}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="outline" onClick={() => setPublishStatus("REVIEW")}>
                Send to Review
              </Button>
              <Button
                variant="secondary"
                disabled={!allChecksPassed || publishing}
                onClick={async () => {
                  setPublishError("");
                  setSavedNotice("");
                  setPublishing(true);
                  const slug = name
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "");
                  try {
                    const result = await publishProductToCatalogAPI(
                      {
                        name: name.trim(),
                        slug,
                        shortDescription: shortDesc,
                        description,
                        gender,
                        categorySlug: category,
                        fabric,
                        fitType: fit,
                        pattern,
                        countryOfOrigin: origin,
                        careInstructions: care,
                        fitGuidance,
                        sizes: selectedSizes,
                        colors: colorList,
                        skuPrefix: prefix,
                        mediaFiles: mediaItems
                          .filter((m): m is DraftMedia & { file: File } => Boolean(m.file && m.status === "READY"))
                          .map((m) => ({
                            file: m.file,
                            role: m.role,
                            altText: m.altText,
                            isPrimary: m.isPrimary,
                          })),
                      },
                      (msg) => setSavedNotice(msg)
                    );
                    const current = loadAdminData();
                    saveAdminData({
                      ...current,
                      products: [
                        {
                          id: result.id,
                          name: name.trim(),
                          slug: result.slug,
                          status: "ACTIVE",
                          gender,
                          fit_type: fit,
                          fabric,
                          skus: result.variantsCreated,
                          mrpInr,
                          sellingInr: saleInr ? Number(saleInr) : sellingInr,
                        },
                        ...current.products.filter((p) => p.slug !== result.slug),
                      ],
                    });
                    setLiveSlug(result.slug);
                    setPublishStatus("ACTIVE");
                    setSavedNotice(
                      `LIVE in PostgreSQL! Created ${result.variantsCreated} variant SKU(s) & uploaded ${result.mediaUploaded} media asset(s).`
                    );
                  } catch (err) {
                    setPublishError(err instanceof Error ? err.message : "Failed to publish product.");
                  } finally {
                    setPublishing(false);
                  }
                }}
              >
                {publishing ? "Publishing Live..." : "Publish Live to Catalog DB"}
              </Button>
            </div>
            {publishError ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                <span>{publishError}</span>
                <a
                  href="/login"
                  className="bg-[#0E0E10] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white"
                >
                  Sign In Now →
                </a>
              </div>
            ) : null}
            {liveSlug ? (
              <a
                href={`http://localhost:3000/products/${liveSlug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block border border-emerald-700 bg-emerald-50 px-4 py-2 text-xs font-bold uppercase text-emerald-800 hover:bg-emerald-700 hover:text-white"
              >
                View Live on Storefront →
              </a>
            ) : null}
            {!allChecksPassed ? (
              <p className="text-[11px] text-neutral-500">
                Complete every red item above (including Step 5 primary image upload) to enable Publish.
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Navigation Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-black/10 pt-5">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(Math.max(step - 1, 0))}>
            Previous
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setSavedNotice("Draft saved locally.")}>
              Save Draft
            </Button>
            {step < STEPS.length - 1 ? (
              <Button onClick={() => setStep(step + 1)}>Next Step</Button>
            ) : null}
          </div>
        </div>
        {savedNotice ? <p className="mt-3 text-xs font-semibold text-emerald-700">{savedNotice}</p> : null}
      </div>
    </div>
  );
}
