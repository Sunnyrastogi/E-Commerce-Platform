"use client";

import { useEffect, useState } from "react";

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  status: "DRAFT" | "REVIEW" | "ACTIVE" | "ARCHIVED";
  gender: string;
  fit_type: string;
  fabric: string;
  skus: number;
  mrpInr: number;
  sellingInr: number;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  parent: string;
  active: boolean;
}

export interface AdminStock {
  sku: string;
  warehouse: string;
  onHand: number;
  reserved: number;
  threshold: number;
}

export interface AdminOrder {
  id: string;
  customer: string;
  gateway: "RAZORPAY" | "STRIPE";
  total: string;
  status: string;
}

export interface AdminCoupon {
  code: string;
  discount: string;
  minOrder: string;
  active: boolean;
}

const STORAGE_KEY = "genswag-admin-crud-v1";

export const DEFAULT_ADMIN_DATA = {
  products: [
    { id: "1", name: "Monolith 280GSM Oversized Tee", slug: "monolith-280gsm-oversized-tee", status: "ACTIVE", gender: "UNISEX", fit_type: "Oversized", fabric: "100% Combed Cotton", skus: 18, mrpInr: 1999, sellingInr: 1499 },
    { id: "2", name: "Studio Acid-Wash Graphic Tee", slug: "studio-acid-wash-graphic-tee", status: "ACTIVE", gender: "MEN", fit_type: "Relaxed", fabric: "Single Jersey", skus: 12, mrpInr: 1799, sellingInr: 1299 },
    { id: "3", name: "Boxy Loopback Heavy Hoodie", slug: "boxy-loopback-heavy-hoodie", status: "ACTIVE", gender: "UNISEX", fit_type: "Oversized", fabric: "420GSM French Terry", skus: 12, mrpInr: 3999, sellingInr: 2899 },
    { id: "4", name: "Utility Ripstop Cargo Pant", slug: "utility-ripstop-cargo-pant", status: "ACTIVE", gender: "MEN", fit_type: "Relaxed", fabric: "Cotton Nylon Ripstop", skus: 12, mrpInr: 3499, sellingInr: 2599 },
    { id: "5", name: "Apex Low Court Sneaker", slug: "apex-low-court-sneaker", status: "ACTIVE", gender: "UNISEX", fit_type: "Regular", fabric: "Leather & Suede", skus: 14, mrpInr: 5999, sellingInr: 4499 },
    { id: "6", name: "Cropped Ribbed Tech Tank", slug: "cropped-ribbed-tech-tank", status: "REVIEW", gender: "WOMEN", fit_type: "Slim", fabric: "Organic Rib Cotton", skus: 10, mrpInr: 1199, sellingInr: 899 },
  ] as AdminProduct[],
  categories: [
    { id: "c1", name: "Men", slug: "men", parent: "Root", active: true },
    { id: "c2", name: "Women", slug: "women", parent: "Root", active: true },
    { id: "c3", name: "Oversized Tees", slug: "oversized-tees", parent: "Unisex", active: true },
    { id: "c4", name: "Hoodies", slug: "hoodies", parent: "Unisex", active: true },
    { id: "c5", name: "Cargos & Trousers", slug: "cargos-trousers", parent: "Men", active: true },
    { id: "c6", name: "Footwear", slug: "footwear", parent: "Unisex", active: true },
  ] as AdminCategory[],
  stock: [
    { sku: "MNT-OBS-S", warehouse: "BOM-01", onHand: 28, reserved: 3, threshold: 5 },
    { sku: "MNT-OBS-M", warehouse: "BOM-01", onHand: 6, reserved: 3, threshold: 5 },
    { sku: "MNT-OBS-L", warehouse: "BOM-01", onHand: 19, reserved: 2, threshold: 5 },
    { sku: "BLH-ASH-L", warehouse: "BOM-01", onHand: 4, reserved: 2, threshold: 5 },
    { sku: "ALC-BON-UK9", warehouse: "LON-01", onHand: 7, reserved: 3, threshold: 5 },
  ] as AdminStock[],
  orders: [
    { id: "KS-20261227-8841", customer: "Aarya Mehta", gateway: "RAZORPAY", total: "₹2,998", status: "CONFIRMED" },
    { id: "KS-20261227-8842", customer: "Kabir Nair", gateway: "STRIPE", total: "£62.00", status: "PACKED" },
    { id: "KS-20261226-8819", customer: "Zoya Kapoor", gateway: "RAZORPAY", total: "₹4,499", status: "SHIPPED" },
  ] as AdminOrder[],
  coupons: [
    { code: "DROP10", discount: "10% OFF Cart", minOrder: "₹1,000", active: true },
    { code: "WELCOME15", discount: "15% OFF First Order", minOrder: "₹2,499", active: true },
  ] as AdminCoupon[],
};

export type AdminData = typeof DEFAULT_ADMIN_DATA;

export function loadAdminData(): AdminData {
  if (typeof window === "undefined") return DEFAULT_ADMIN_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_DATA;
    return { ...DEFAULT_ADMIN_DATA, ...(JSON.parse(raw) as Partial<AdminData>) };
  } catch {
    return DEFAULT_ADMIN_DATA;
  }
}

export function saveAdminData(data: AdminData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

export function useAdminData() {
  const [data, setData] = useState<AdminData>(DEFAULT_ADMIN_DATA);

  useEffect(() => {
    setData(loadAdminData());
  }, []);

  function update(updater: (prev: AdminData) => AdminData) {
    setData((prev) => {
      const next = updater(prev);
      saveAdminData(next);
      return next;
    });
  }

  return { data, update };
}
