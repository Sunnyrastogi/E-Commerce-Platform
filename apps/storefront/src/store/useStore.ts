"use client";

import type { CartItem, CurrencyCode } from "@kinetik/frontend-types";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  roles: string[];
  mode: "api" | "preview";
}

export interface SavedAddress {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  countryCode: string;
  isDefault?: boolean;
}

export interface LocalOrder {
  orderNumber: string;
  createdAt: string;
  status: string;
  currency: CurrencyCode;
  totalMinor: number;
  paymentProvider: "RAZORPAY" | "STRIPE";
  items: CartItem[];
  shippingCity: string;
  shippingPostalCode: string;
}

interface StoreState {
  currency: CurrencyCode;
  countryCode: "IN" | "US" | "GB" | "DE";
  cart: CartItem[];
  cartDrawerOpen: boolean;
  wishlist: string[];
  recentlyViewed: string[];
  user: AuthUser | null;
  addresses: SavedAddress[];
  orders: LocalOrder[];
  setMarket: (countryCode: "IN" | "US" | "GB" | "DE", currency: CurrencyCode) => void;
  setCartDrawerOpen: (open: boolean) => void;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  removeFromCart: (sku: string) => void;
  updateQty: (sku: string, quantity: number) => void;
  clearCart: () => void;
  toggleWishlist: (slug: string) => void;
  recordViewed: (slug: string) => void;
  setUser: (user: AuthUser | null) => void;
  logout: () => void;
  addAddress: (addr: Omit<SavedAddress, "id">) => void;
  removeAddress: (id: string) => void;
  addOrder: (order: LocalOrder) => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set) => ({
      currency: "INR",
      countryCode: "IN",
      cart: [],
      cartDrawerOpen: false,
      wishlist: [],
      recentlyViewed: [],
      user: null,
      addresses: [
        {
          id: "addr-demo-1",
          label: "Home",
          recipient: "Aarya Mehta",
          phone: "+91 98200 00000",
          line1: "402 Bandra West, Linking Road",
          city: "Mumbai",
          state: "Maharashtra",
          postalCode: "400050",
          countryCode: "IN",
          isDefault: true,
        },
      ],
      orders: [],
      setMarket: (countryCode, currency) => set({ countryCode, currency }),
      setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),
      addToCart: (item, openDrawer = true) =>
        set((state) => {
          const existing = state.cart.find((c) => c.sku === item.sku);
          const cart = existing
            ? state.cart.map((c) =>
                c.sku === item.sku ? { ...c, quantity: c.quantity + item.quantity } : c
              )
            : [...state.cart, item];
          return { cart, cartDrawerOpen: openDrawer ? true : state.cartDrawerOpen };
        }),
      removeFromCart: (sku) =>
        set((state) => ({ cart: state.cart.filter((c) => c.sku !== sku) })),
      updateQty: (sku, quantity) =>
        set((state) => ({
          cart:
            quantity <= 0
              ? state.cart.filter((c) => c.sku !== sku)
              : state.cart.map((c) => (c.sku === sku ? { ...c, quantity } : c)),
        })),
      clearCart: () => set({ cart: [] }),
      toggleWishlist: (slug) =>
        set((state) => ({
          wishlist: state.wishlist.includes(slug)
            ? state.wishlist.filter((s) => s !== slug)
            : [...state.wishlist, slug],
        })),
      recordViewed: (slug) =>
        set((state) => ({
          recentlyViewed: [slug, ...state.recentlyViewed.filter((s) => s !== slug)].slice(0, 8),
        })),
      setUser: (user) => set({ user }),
      logout: () => set({ user: null }),
      addAddress: (addr) =>
        set((state) => ({
          addresses: [...state.addresses, { ...addr, id: `addr-${Date.now()}` }],
        })),
      removeAddress: (id) =>
        set((state) => ({ addresses: state.addresses.filter((a) => a.id !== id) })),
      addOrder: (order) => set((state) => ({ orders: [order, ...state.orders] })),
    }),
    {
      name: "kinetik-storefront-v2",
      partialize: (state) => ({
        currency: state.currency,
        countryCode: state.countryCode,
        cart: state.cart,
        wishlist: state.wishlist,
        recentlyViewed: state.recentlyViewed,
        user: state.user,
        addresses: state.addresses,
        orders: state.orders,
      }),
    }
  )
);
