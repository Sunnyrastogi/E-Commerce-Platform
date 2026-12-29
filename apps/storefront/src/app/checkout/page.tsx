"use client";

import { SERVICE_URLS, formatMoney } from "@kinetik/frontend-utils";
import { Badge, Button } from "@kinetik/ui";
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Printer,
  ShieldCheck,
  Smartphone,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/store/useStore";

export default function CheckoutPage() {
  const { cart, currency, countryCode, clearCart, user, addOrder } = useStore();
  const [email, setEmail] = useState(user?.email ?? "");
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [coupon, setCoupon] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "STRIPE">(
    countryCode === "IN" ? "RAZORPAY" : "STRIPE"
  );
  const [rzpSubMethod, setRzpSubMethod] = useState<"UPI" | "CARD" | "NETBANKING">("UPI");

  // Modal & confirmation states
  const [showGatewayModal, setShowGatewayModal] = useState(false);
  const [pendingOrderNumber, setPendingOrderNumber] = useState("");
  const [pendingPayRef, setPendingPayRef] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [processing, setProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    paymentRef: string;
    provider: "RAZORPAY" | "STRIPE";
    totalMinor: number;
    itemsCount: number;
  } | null>(null);

  const subtotal = cart.reduce((sum, item) => sum + item.unit_price_minor * item.quantity, 0);
  const shipping =
    subtotal >= (currency === "INR" ? 199900 : 9500) ? 0 : currency === "INR" ? 9900 : 1200;
  const isValidCoupon = coupon.trim().toUpperCase() === "DROP10";
  const discount = isValidCoupon ? Math.round(subtotal * 0.1) : 0;
  const taxInclusive = currency === "INR";
  const taxAmount = taxInclusive ? Math.round(((subtotal - discount) * 12) / 112) : Math.round((subtotal - discount) * 0.08);
  const total = Math.max(subtotal - discount, 0) + shipping + (taxInclusive ? 0 : taxAmount);

  function applyCoupon() {
    const code = coupon.trim().toUpperCase();
    if (!code) {
      setCouponMsg("");
      return;
    }
    if (code === "DROP10") {
      setCouponMsg("Coupon DROP10 applied — 10% OFF!");
    } else {
      setCouponMsg("Invalid coupon. Try DROP10 for 10% off.");
    }
  }

  async function initiatePayment(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setPaymentError("");
    setProcessing(true);

    const orderNumber = `KS-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;
    let providerRef =
      paymentMethod === "RAZORPAY"
        ? `order_rzp_sbx_${orderNumber.slice(-4)}`
        : `pi_stripe_sbx_${orderNumber.slice(-4)}`;

    try {
      // 1. Create Payment Intent (idempotent) on payment-service (:8008)
      const payRes = await fetch(`${SERVICE_URLS.payment}/payments/intents/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_number: orderNumber,
          amount_minor: total,
          currency,
          idempotency_key: `chk-${orderNumber}`,
          provider: paymentMethod,
        }),
      }).catch(() => null);

      if (payRes && payRes.ok) {
        const payData = (await payRes.json()) as { provider_reference_id?: string };
        if (payData.provider_reference_id) providerRef = payData.provider_reference_id;
      }

      // 2. Reserve SKU stock atomically on inventory-service (:8002) if online
      await Promise.all(
        cart.map((item) =>
          fetch(`${SERVICE_URLS.inventory}/inventory/reservations/reserve/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sku: item.sku,
              quantity: item.quantity,
              order_reference: orderNumber,
              idempotency_key: `res-${orderNumber}-${item.sku}`,
            }),
          }).catch(() => null)
        )
      );

      // 3. Create Order snapshot on order-service (:8007) if online
      await fetch(`${SERVICE_URLS.order}/orders/orders/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_number: orderNumber,
          contact_email: email,
          currency,
          country_code: countryCode,
          subtotal_minor: subtotal,
          discount_minor: discount,
          tax_minor: taxAmount,
          shipping_minor: shipping,
          grand_total_minor: total,
          coupon_code: isValidCoupon ? "DROP10" : "",
          shipping_address_snapshot: {
            full_name: fullName,
            phone,
            address,
            city,
            state: stateName,
            postal_code: postalCode,
            country_code: countryCode,
          },
          billing_address_snapshot: {
            full_name: fullName,
            address,
            city,
            postal_code: postalCode,
          },
        }),
      }).catch(() => null);

      setPendingOrderNumber(orderNumber);
      setPendingPayRef(providerRef);
      setShowGatewayModal(true);
    } finally {
      setProcessing(false);
    }
  }

  function completeSandboxCapture(outcome: "SUCCESS" | "FAIL") {
    if (outcome === "FAIL") {
      setPaymentError("Payment declined in sandbox test. No money was charged — retry anytime.");
      return;
    }

    const itemsCount = cart.reduce((acc, i) => acc + i.quantity, 0);
    addOrder({
      orderNumber: pendingOrderNumber,
      createdAt: new Date().toISOString(),
      status: "CONFIRMED",
      currency,
      totalMinor: total,
      paymentProvider: paymentMethod,
      items: cart,
      shippingCity: city,
      shippingPostalCode: postalCode,
    });
    setConfirmedOrder({
      orderNumber: pendingOrderNumber,
      paymentRef: pendingPayRef,
      provider: paymentMethod,
      totalMinor: total,
      itemsCount,
    });
    setShowGatewayModal(false);
    clearCart();
  }

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16">
        <div className="border border-black/15 bg-white p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-700" />
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700">
            Order Confirmed
          </p>
          <h1 className="mt-1 text-3xl font-black uppercase tracking-tight">Thank You!</h1>
          <p className="mt-2 font-mono text-sm font-bold">{confirmedOrder.orderNumber}</p>

          <div className="mt-6 space-y-2 border-y border-black/10 py-4 text-left text-xs">
            <div className="flex justify-between">
              <span className="text-neutral-500">Payment Gateway</span>
              <span className="font-bold">{confirmedOrder.provider} (Sandbox)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Payment Reference</span>
              <span className="font-mono font-semibold">{confirmedOrder.paymentRef}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-500">Items</span>
              <span className="font-semibold">{confirmedOrder.itemsCount}</span>
            </div>
            <div className="flex justify-between text-sm font-black">
              <span>Amount Paid</span>
              <span>{formatMoney(confirmedOrder.totalMinor, currency)}</span>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-neutral-500">
            Add live/sandbox keys for Razorpay or Stripe in <code>.env</code> for real bank capture.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href={`/orders?ref=${confirmedOrder.orderNumber}`}>
              <Button>Track Order</Button>
            </Link>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print Receipt
            </Button>
            <Link href="/shop">
              <Button variant="ghost">Continue Shopping</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-4">
        <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Secure Checkout</h1>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-600">
          <Lock className="h-3.5 w-3.5" /> Encrypted · Zero Card/CVV Stored
        </span>
      </div>

      {cart.length === 0 ? (
        <div className="mt-10 border border-black/15 bg-white p-14 text-center">
          <p className="text-sm font-semibold text-neutral-700">Your shopping bag is empty.</p>
          <Link href="/shop" className="mt-5 inline-block">
            <Button>Browse GENSWAG Drops</Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={initiatePayment} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="border border-black/10 bg-white p-5 sm:p-6">
              <h2 className="text-xs font-black uppercase tracking-[0.16em]">1. Contact &amp; Shipping</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input required type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} className="border border-black/20 px-3 py-2.5 text-sm sm:col-span-2" />
                <input required placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="border border-black/20 px-3 py-2.5 text-sm" />
                <input required placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} className="border border-black/20 px-3 py-2.5 text-sm" />
                <input required placeholder="Street address, flat / building" value={address} onChange={(e) => setAddress(e.target.value)} className="border border-black/20 px-3 py-2.5 text-sm sm:col-span-2" />
                <input required placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="border border-black/20 px-3 py-2.5 text-sm" />
                <input required placeholder="State / Province" value={stateName} onChange={(e) => setStateName(e.target.value)} className="border border-black/20 px-3 py-2.5 text-sm" />
                <input required placeholder={countryCode === "IN" ? "6-digit PIN code" : "Postal / ZIP code"} value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="border border-black/20 px-3 py-2.5 text-sm sm:col-span-2" />
              </div>
            </section>

            <section className="border border-black/10 bg-white p-5 sm:p-6">
              <h2 className="text-xs font-black uppercase tracking-[0.16em]">2. Payment Method</h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className={`cursor-pointer border p-4 ${paymentMethod === "RAZORPAY" ? "border-[#0E0E10] bg-[#0E0E10]/5" : "border-black/15"}`}>
                  <input type="radio" name="provider" checked={paymentMethod === "RAZORPAY"} onChange={() => setPaymentMethod("RAZORPAY")} className="mr-2" />
                  <span className="text-xs font-bold uppercase">Razorpay (India)</span>
                  <p className="mt-1 pl-5 text-[11px] text-neutral-500">UPI, Cards, Netbanking, Wallets</p>
                </label>
                <label className={`cursor-pointer border p-4 ${paymentMethod === "STRIPE" ? "border-[#0E0E10] bg-[#0E0E10]/5" : "border-black/15"}`}>
                  <input type="radio" name="provider" checked={paymentMethod === "STRIPE"} onChange={() => setPaymentMethod("STRIPE")} className="mr-2" />
                  <span className="text-xs font-bold uppercase">Stripe (Global)</span>
                  <p className="mt-1 pl-5 text-[11px] text-neutral-500">Cards, Apple Pay, Google Pay</p>
                </label>
              </div>

              {paymentMethod === "RAZORPAY" ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {(["UPI", "CARD", "NETBANKING"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setRzpSubMethod(m)}
                      className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[10px] font-bold uppercase ${
                        rzpSubMethod === m ? "border-[#0E0E10] bg-[#0E0E10] text-white" : "border-black/20"
                      }`}
                    >
                      {m === "UPI" ? <Smartphone className="h-3 w-3" /> : <CreditCard className="h-3 w-3" />}
                      {m}
                    </button>
                  ))}
                </div>
              ) : null}
            </section>
          </div>

          <aside className="h-fit border border-black/15 bg-white p-5 sm:p-6 lg:col-span-5">
            <h2 className="text-xs font-black uppercase tracking-[0.16em]">Order Summary</h2>
            <div className="mt-4 space-y-2 border-b border-black/10 pb-4 text-xs">
              {cart.map((item) => (
                <div key={item.sku} className="flex justify-between gap-2">
                  <span>{item.product_name} ({item.size_label}) × {item.quantity}</span>
                  <span className="font-semibold">{formatMoney(item.unit_price_minor * item.quantity, currency)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <input
                placeholder="Coupon (try DROP10)"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                className="flex-1 border border-black/20 px-3 py-2 text-xs uppercase"
              />
              <Button type="button" variant="outline" className="px-4 py-2 text-[10px]" onClick={applyCoupon}>
                Apply
              </Button>
            </div>
            {couponMsg ? (
              <p className={`mt-1.5 text-[11px] font-semibold ${isValidCoupon ? "text-emerald-700" : "text-red-600"}`}>
                {couponMsg}
              </p>
            ) : null}

            <div className="mt-4 space-y-2 border-b border-black/10 pb-4 text-xs">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(subtotal, currency)}</span></div>
              {discount > 0 ? <div className="flex justify-between text-emerald-700"><span>Coupon (DROP10)</span><span>-{formatMoney(discount, currency)}</span></div> : null}
              <div className="flex justify-between"><span>{taxInclusive ? "GST (Included 12%)" : "Estimated Tax (8%)"}</span><span>{formatMoney(taxAmount, currency)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{shipping === 0 ? "FREE" : formatMoney(shipping, currency)}</span></div>
            </div>

            <div className="mt-4 flex justify-between text-base font-black">
              <span>Total</span><span>{formatMoney(total, currency)}</span>
            </div>

            <Button type="submit" disabled={processing} className="mt-6 w-full py-4">
              {processing ? "Preparing Payment..." : `Pay ${formatMoney(total, currency)}`}
            </Button>
          </aside>
        </form>
      )}

      {/* Sandbox Payment Verification Modal */}
      {showGatewayModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md border border-black/15 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                <span className="text-xs font-black uppercase tracking-[0.14em]">
                  {paymentMethod} Checkout
                </span>
              </div>
              <button type="button" onClick={() => setShowGatewayModal(false)} aria-label="Close payment modal">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Order</span>
                <span className="font-mono font-bold">{pendingOrderNumber}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Reference</span>
                <span className="font-mono">{pendingPayRef}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-500">Amount</span>
                <span className="text-base font-black">{formatMoney(total, currency)}</span>
              </div>
            </div>

            <div className="mt-4 border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
              <Badge tone="warning" className="mb-1.5">Sandbox Mode</Badge>
              <p>
                Real {paymentMethod} keys aren&apos;t set in <code>.env</code> yet, so no money is charged.
                Test both success and failure webhook paths below:
              </p>
            </div>

            {paymentError ? (
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-red-700">
                <XCircle className="h-4 w-4" /> {paymentError}
              </p>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <Button variant="outline" onClick={() => completeSandboxCapture("FAIL")}>
                Simulate Failure
              </Button>
              <Button variant="secondary" onClick={() => completeSandboxCapture("SUCCESS")}>
                Simulate Success
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
