"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";

export function getAdminAccessToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem("kinetik-admin-session");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken ?? "";
  } catch {
    return "";
  }
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const token = getAdminAccessToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export interface PublishProductPayload {
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  gender: string;
  categorySlug: string;
  fabric: string;
  fitType: string;
  pattern: string;
  countryOfOrigin: string;
  careInstructions: string;
  fitGuidance: string;
  sizes: string[];
  colors: Array<{ name: string; hex: string }>;
  skuPrefix: string;
  mediaFiles: Array<{
    file: File;
    role: string;
    altText: string;
    isPrimary: boolean;
  }>;
}

export async function publishProductToCatalogAPI(
  payload: PublishProductPayload,
  onProgress?: (msg: string) => void
): Promise<{ id: string; slug: string; variantsCreated: number; mediaUploaded: number }> {
  const token = getAdminAccessToken();
  if (!token) {
    throw new Error(
      "Missing live Admin JWT token. Sign in at /login with identity-service (:8004) running to publish to PostgreSQL."
    );
  }

  onProgress?.("1/6 Resolving category ID from Catalog Service...");
  const catsRes = await fetch(`${SERVICE_URLS.catalog}/catalog/categories/`);
  if (!catsRes.ok) throw new Error("Failed to reach Catalog Service (:8001).");
  const cats = (await catsRes.json()) as Array<{ id: string; slug: string }>;
  const matchedCat = cats.find((c) => c.slug === payload.categorySlug) ?? cats[0];
  if (!matchedCat) throw new Error("No categories exist in Catalog DB. Run seed_catalog first.");

  onProgress?.("2/6 Creating product record in PostgreSQL...");
  const prodRes = await fetch(`${SERVICE_URLS.catalog}/admin/catalog/products/`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      name: payload.name,
      slug: payload.slug,
      short_description: payload.shortDescription,
      description: payload.description,
      gender: payload.gender,
      product_type: payload.categorySlug,
      fabric: payload.fabric,
      fit_type: payload.fitType,
      pattern: payload.pattern,
      country_of_origin: payload.countryOfOrigin,
      care_instructions: payload.careInstructions,
      fit_guidance: payload.fitGuidance,
      category_ids: [matchedCat.id],
      primary_category_id: matchedCat.id,
    }),
  });
  if (!prodRes.ok) {
    const errText = await prodRes.text();
    throw new Error(`Product create failed (${prodRes.status}): ${errText}`);
  }
  const product = (await prodRes.json()) as { id: string; slug: string };

  onProgress?.("3/6 Creating Size & Colour options...");
  const sizeOptRes = await fetch(`${SERVICE_URLS.catalog}/admin/catalog/options/`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      product: product.id,
      name: "Size",
      code: "size",
      option_type: "SIZE",
      display_order: 0,
    }),
  });
  const sizeOpt = (await sizeOptRes.json()) as { id: string };
  for (let i = 0; i < payload.sizes.length; i += 1) {
    const label = payload.sizes[i];
    await fetch(`${SERVICE_URLS.catalog}/admin/catalog/option-values/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        option: sizeOpt.id,
        value: label,
        code: label.toLowerCase().replace(/\s+/g, "-"),
        display_order: i,
      }),
    });
  }

  const colorOptRes = await fetch(`${SERVICE_URLS.catalog}/admin/catalog/options/`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({
      product: product.id,
      name: "Colour",
      code: "colour",
      option_type: "COLOR",
      display_order: 1,
    }),
  });
  const colorOpt = (await colorOptRes.json()) as { id: string };
  for (let i = 0; i < payload.colors.length; i += 1) {
    const c = payload.colors[i];
    await fetch(`${SERVICE_URLS.catalog}/admin/catalog/option-values/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        option: colorOpt.id,
        value: c.name,
        code: c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        hex_color: c.hex,
        display_order: i,
      }),
    });
  }

  onProgress?.("4/6 Generating variant SKU matrix...");
  const genRes = await fetch(
    `${SERVICE_URLS.catalog}/admin/catalog/products/${product.id}/generate-variants/`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ sku_prefix: payload.skuPrefix }),
    }
  );
  const genData = (await genRes.json()) as { created_count?: number };

  onProgress?.(`5/6 Uploading ${payload.mediaFiles.length} media file(s) via presign -> PUT -> complete...`);
  let uploadedCount = 0;
  for (let i = 0; i < payload.mediaFiles.length; i += 1) {
    const mf = payload.mediaFiles[i];
    const presignRes = await fetch(
      `${SERVICE_URLS.catalog}/admin/catalog/products/${product.id}/media/presign/`,
      {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          filename: mf.file.name,
          content_type: mf.file.type,
          file_size: mf.file.size,
          role: mf.role,
          alt_text: mf.altText,
          sort_order: i,
          is_primary: mf.isPrimary,
        }),
      }
    );
    if (!presignRes.ok) continue;
    const { media, upload } = (await presignRes.json()) as {
      media: { id: string };
      upload: { upload_url: string; required_headers?: Record<string, string> };
    };
    const putRes = await fetch(upload.upload_url, {
      method: "PUT",
      headers: upload.required_headers ?? { "Content-Type": mf.file.type },
      body: mf.file,
    });
    if (!putRes.ok) continue;
    const completeRes = await fetch(`${SERVICE_URLS.catalog}/admin/catalog/media/${media.id}/complete/`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ verified_file_size: mf.file.size }),
    });
    if (completeRes.ok) uploadedCount += 1;
  }

  onProgress?.("6/6 Publishing product ACTIVE...");
  const pubRes = await fetch(
    `${SERVICE_URLS.catalog}/admin/catalog/products/${product.id}/transition/`,
    {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ status: "ACTIVE" }),
    }
  );
  if (!pubRes.ok) {
    const errText = await pubRes.text();
    throw new Error(`Publish transition failed (${pubRes.status}): ${errText}`);
  }

  return {
    id: product.id,
    slug: product.slug,
    variantsCreated: genData.created_count ?? 0,
    mediaUploaded: uploadedCount,
  };
}

export async function catalogAdminAction(
  path: string,
  method: "POST" | "DELETE" | "PATCH",
  body?: Record<string, unknown>
): Promise<Response> {
  return fetch(`${SERVICE_URLS.catalog}${path}`, {
    method,
    headers: authHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });
}
