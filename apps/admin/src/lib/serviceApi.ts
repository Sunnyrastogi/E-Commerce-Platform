"use client";

import { getAdminAccessToken } from "@/lib/catalogApi";

export async function apiRequest<T>(
  url: string,
  options?: { method?: string; body?: unknown }
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const token = getAdminAccessToken();
  try {
    const res = await fetch(url, {
      method: options?.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      return { ok: false, status: res.status, error: txt || `HTTP ${res.status}` };
    }
    if (res.status === 204) return { ok: true, data: null as T };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false, status: 0, error: "Service offline" };
  }
}

export function extractList<T>(payload: T[] | { results?: T[] }): T[] {
  if (Array.isArray(payload)) return payload;
  return payload.results ?? [];
}
