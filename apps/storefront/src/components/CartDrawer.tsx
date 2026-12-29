"use client";

import { formatMoney } from "@kinetik/frontend-utils";
import { Button } from "@kinetik/ui";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import Link from "next/link";
import { useStore } from "@/store/useStore";

export function CartDrawer() {
  const { cart, currency, cartDrawerOpen, setCartDrawerOpen, updateQty, removeFromCart } = useStore();
  if (!cartDrawerOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unit_price_minor * item.quantity, 0);
  const freeThreshold = currency === "INR" ? 199900 : 9500;
  const remaining = Math.max(freeThreshold - subtotal, 0);
  const progress = Math.min((subtotal / freeThreshold) * 100, 100);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
      <button
        type="button"
        aria-label="Close bag overlay"
        className="flex-1"
        onClick={() => setCartDrawerOpen(false)}
      />
      <div className="flex h-full w-full max-w-md flex-col bg-[#F8F7F4] shadow-2xl">
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4" />
            <h2 className="text-xs font-black uppercase tracking-[0.18em]">
              Your Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close bag"
            className="p-1.5 hover:bg-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div className="border-b border-black/10 bg-white px-5 py-3">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700">
            <Truck className="h-3.5 w-3.5 text-[#E11D2E]" />
            {remaining === 0
              ? "Unlocked FREE Express Shipping!"
              : `Add ${formatMoney(remaining, currency)} more for FREE Express Shipping`}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden bg-neutral-200">
            <div
              className="h-full bg-[#0E0E10] transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-neutral-300" />
              <p className="mt-3 text-sm font-semibold text-neutral-600">Your bag is empty</p>
              <Link
                href="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="mt-5 inline-block"
              >
                <Button>Explore Drops</Button>
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.sku} className="flex gap-3 border border-black/10 bg-white p-3">
                <img
                  src={item.image_url}
                  alt={item.product_name}
                  className="h-24 w-20 shrink-0 bg-[#E5E2DC] object-cover"
                />
                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/products/${item.product_slug}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="text-xs font-bold leading-snug hover:underline"
                      >
                        {item.product_name}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {item.color_name} · {item.size_label}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.sku)}
                      aria-label={`Remove ${item.product_name}`}
                      className="text-neutral-400 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center border border-black/20">
                      <button
                        type="button"
                        onClick={() => updateQty(item.sku, item.quantity - 1)}
                        className="p-1"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-[11px] font-bold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.sku, item.quantity + 1)}
                        className="p-1"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="text-xs font-bold">
                      {formatMoney(item.unit_price_minor * item.quantity, currency)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 ? (
          <div className="border-t border-black/10 bg-white px-5 py-4">
            <div className="flex items-center justify-between text-sm font-black">
              <span>Subtotal</span>
              <span>{formatMoney(subtotal, currency)}</span>
            </div>
            <p className="mt-1 text-[10px] text-neutral-500">
              Taxes &amp; coupon codes applied at checkout.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link href="/cart" onClick={() => setCartDrawerOpen(false)}>
                <Button variant="outline" className="w-full px-3">View Bag</Button>
              </Link>
              <Link href="/checkout" onClick={() => setCartDrawerOpen(false)}>
                <Button className="w-full px-3">Checkout</Button>
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
