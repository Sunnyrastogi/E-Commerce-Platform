"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Button } from "@kinetik/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/store/useStore";

export default function RegisterPage() {
  const router = useRouter();
  const { setUser } = useStore();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${SERVICE_URLS.identity}/identity/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      if (res.ok) {
        const created = (await res.json()) as { id: string; email: string; full_name: string };
        setUser({ ...created, roles: ["CUSTOMER"], mode: "api" });
        router.push("/account");
        return;
      }
      const errBody = await res.json().catch(() => null);
      setError(errBody?.email?.[0] ?? "Could not create account.");
    } catch {
      setUser({
        id: `preview-${Date.now()}`,
        email,
        full_name: fullName,
        roles: ["CUSTOMER"],
        mode: "preview",
      });
      router.push("/account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="border border-black/15 bg-white p-6 sm:p-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E11D2E]">
          Join GENSWAG
        </p>
        <h1 className="mt-2 text-3xl font-black uppercase tracking-tight">Create Account</h1>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            required
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border border-black/20 px-3 py-2.5 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border border-black/20 px-3 py-2.5 text-sm"
          />
          <input
            required
            type="password"
            minLength={8}
            placeholder="Password (min 8 characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border border-black/20 px-3 py-2.5 text-sm"
          />
          {error ? <p className="text-xs font-semibold text-red-700">{error}</p> : null}
          <Button type="submit" disabled={loading} className="w-full py-3.5">
            {loading ? "Creating Account..." : "Create Account"}
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-black/10 pt-5 text-xs">
          <span className="text-neutral-600">Already have an account?</span>
          <Link href="/login" className="font-bold uppercase tracking-[0.12em] underline underline-offset-4">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
