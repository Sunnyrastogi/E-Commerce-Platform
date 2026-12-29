"use client";

import { formatMoney } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import { LogOut, MapPin, Package, Plus, Trash2, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/store/useStore";

export default function AccountPage() {
  const router = useRouter();
  const { user, logout, addresses, addAddress, removeAddress, orders } = useStore();
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [line1, setLine1] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <User className="mx-auto h-10 w-10 text-neutral-400" />
        <h1 className="mt-4 text-3xl font-black uppercase tracking-tight">Your Account</h1>
        <p className="mt-2 text-xs text-neutral-600">
          Sign in to manage addresses, track orders, and view saved items.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Link href="/login"><Button>Sign In</Button></Link>
          <Link href="/register"><Button variant="outline">Create Account</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-black uppercase tracking-tight">{user.full_name}</h1>
            <Badge tone={user.mode === "api" ? "success" : "warning"}>
              {user.mode === "api" ? "Verified Session" : "Preview Session"}
            </Badge>
          </div>
          <p className="mt-1 text-xs text-neutral-600">{user.email}</p>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            logout();
            router.push("/");
          }}
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </Button>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Saved Addresses */}
        <section className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em]">
              <MapPin className="h-4 w-4" /> Saved Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddrForm((s) => !s)}
              className="inline-flex items-center gap-1 text-[11px] font-bold uppercase underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add Address
            </button>
          </div>

          {showAddrForm ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addAddress({
                  label: "Saved",
                  recipient: user.full_name,
                  phone: "",
                  line1,
                  city,
                  state,
                  postalCode,
                  countryCode: "IN",
                });
                setLine1("");
                setCity("");
                setState("");
                setPostalCode("");
                setShowAddrForm(false);
              }}
              className="space-y-3 border border-black/15 bg-white p-4"
            >
              <input required placeholder="Street address" value={line1} onChange={(e) => setLine1(e.target.value)} className="w-full border border-black/20 px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="border border-black/20 px-3 py-2 text-xs" />
                <input required placeholder="State" value={state} onChange={(e) => setState(e.target.value)} className="border border-black/20 px-3 py-2 text-xs" />
              </div>
              <input required placeholder="PIN / Postal code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="w-full border border-black/20 px-3 py-2 text-xs" />
              <Button type="submit" className="w-full py-2.5">Save Address</Button>
            </form>
          ) : null}

          {addresses.map((addr) => (
            <div key={addr.id} className="flex items-start justify-between border border-black/10 bg-white p-4 text-xs">
              <div>
                <p className="font-bold uppercase tracking-[0.12em]">{addr.label}</p>
                <p className="mt-1 text-neutral-700">{addr.recipient}</p>
                <p className="text-neutral-600">{addr.line1}, {addr.city}, {addr.state} {addr.postalCode}</p>
              </div>
              <button type="button" onClick={() => removeAddress(addr.id)} className="text-neutral-400 hover:text-red-700" aria-label="Delete address">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </section>

        {/* Recent Orders */}
        <section className="space-y-4 lg:col-span-6">
          <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em]">
            <Package className="h-4 w-4" /> Recent Orders ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <div className="border border-black/10 bg-white p-8 text-center text-xs text-neutral-600">
              No orders placed yet.
              <div className="mt-4"><Link href="/shop"><Button variant="outline">Start Shopping</Button></Link></div>
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.orderNumber} className="border border-black/10 bg-white p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold">{ord.orderNumber}</span>
                  <Badge tone="neutral">{ord.status}</Badge>
                </div>
                <p className="mt-1 text-neutral-600">
                  {ord.items.length} item(s) · {formatMoney(ord.totalMinor, ord.currency)} · {ord.paymentProvider}
                </p>
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
