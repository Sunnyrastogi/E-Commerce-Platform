"use client";

import { formatMoney } from "@kinetik/frontend-utils";
import { Button } from "@kinetik/ui";
import { Minus, Plus, Trash2, Truck } from "lucide-react";
import Link from "next/link";
import { useStore } from "@/store/useStore";

export default function CartPage() {
  const { cart, currency, updateQty, removeFromCart, clearCart } = useStore();
  const subtotal = cart.reduce((sum, item) => sum + item.unit_price_minor * item.quantity, 0);
  const threshold = currency === "INR" ? 199900 : 9500;
  const remaining = Math.max(threshold - subtotal, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between">
        <h1 className="text-3xl font-black uppercase tracking-tight">Shopping Bag</h1>
        {cart.length > 0 ? (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-neutral-500 underline hover:text-red-700"
          >
            Clear Bag
          </button>
        ) : null}
      </div>

      {cart.length === 0 ? (
        <div className="mt-10 border border-black/15 bg-white p-14 text-center">
          <p className="text-sm font-semibold text-neutral-600">Your bag is currently empty.</p>
          <Link href="/shop" className="mt-5 inline-block">
            <Button>Continue Shopping</Button>
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 flex items-center gap-2 border border-black/10 bg-white px-4 py-3 text-xs font-semibold">
            <Truck className="h-4 w-4 text-[#E11D2E]" />
            {remaining === 0
              ? "Unlocked FREE Express Shipping!"
              : `Add ${formatMoney(remaining, currency)} more for FREE Express Shipping.`}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              {cart.map((item) => (
                <div key={item.sku} className="flex gap-4 border border-black/10 bg-white p-4">
                  <img
                    src={item.image_url}
                    alt={item.product_name}
                    className="h-28 w-24 shrink-0 bg-[#E5E2DC] object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <Link href={`/products/${item.product_slug}`} className="text-sm font-bold hover:underline">
                        {item.product_name}
                      </Link>
                      <p className="mt-1 text-xs text-neutral-500">
                        {item.color_name} · Size {item.size_label} · SKU {item.sku}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center border border-black/20">
                        <button type="button" onClick={() => updateQty(item.sku, item.quantity - 1)} className="p-1.5" aria-label="Decrease">
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-xs font-bold">{item.quantity}</span>
                        <button type="button" onClick={() => updateQty(item.sku, item.quantity + 1)} className="p-1.5" aria-label="Increase">
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-bold">
                          {formatMoney(item.unit_price_minor * item.quantity, currency)}
                        </span>
                        <button type="button" onClick={() => removeFromCart(item.sku)} aria-label="Remove item" className="text-neutral-400 hover:text-red-700">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="h-fit border border-black/15 bg-white p-6 lg:col-span-4">
              <h2 className="text-xs font-black uppercase tracking-[0.16em]">Order Summary</h2>
              <div className="mt-4 space-y-2 border-b border-black/10 pb-4 text-xs">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-bold">{formatMoney(subtotal, currency)}</span>
                </div>
                <div className="flex justify-between text-neutral-500">
                  <span>Shipping</span>
                  <span>{remaining === 0 ? "FREE" : "Calculated at checkout"}</span>
                </div>
              </div>
              <Link href="/checkout" className="mt-5 block">
                <Button className="w-full py-4">Proceed to Checkout</Button>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
