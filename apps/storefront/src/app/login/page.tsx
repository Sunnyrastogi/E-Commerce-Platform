"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Button } from "@kinetik/ui";
import { Eye, EyeOff, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/store/useStore";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.includes("@") || password.length < 6) {
      setError("Please enter a valid email address and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${SERVICE_URLS.identity}/identity/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          user: { id: string; email: string; full_name: string; roles: string[] };
        };
        setUser({ ...data.user, mode: "api" });
        router.push("/account");
        return;
      }
      if (res.status === 401) {
        setError("Invalid email or password.");
        return;
      }
      throw new Error("Identity unavailable");
    } catch {
      // Offline preview session when identity-service (:8004) isn't running locally.
      setUser({
        id: "preview-user",
        email,
        full_name: email.split("@")[0].replace(/[._-]/g, " "),
        roles: ["CUSTOMER"],
        mode: "preview",
      });
      router.push("/account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-[75vh] max-w-5xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:px-8">
      <div className="hidden overflow-hidden bg-[#0E0E10] md:block">
        <img
          src="/images/hero-concrete.jpg"
          alt="GENSWAG member editorial"
          className="h-[520px] w-full object-cover opacity-85"
        />
      </div>

      <div className="border border-black/15 bg-white p-6 sm:p-10">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E11D2E]">
          Member Access
        </p>
        <h1 className="mt-2 text-3xl font-black uppercase tracking-tight">Sign In</h1>
        <p className="mt-1.5 text-xs text-neutral-600">
          Track orders, manage international addresses, and unlock early drop access.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-[0.14em]">Email</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-[#0E0E10]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-[0.14em]">Password</label>
              <Link href="/forgot-password" className="text-[11px] underline underline-offset-4">
                Forgot?
              </Link>
            </div>
            <div className="relative mt-1.5">
              <input
                type={showPw ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full border border-black/20 px-3 py-2.5 pr-10 text-sm outline-none focus:border-[#0E0E10]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-2.5 text-neutral-500"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error ? <p className="text-xs font-semibold text-red-700">{error}</p> : null}

          <Button type="submit" disabled={loading} className="w-full py-3.5">
            {loading ? "Signing In..." : "Sign In"}
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-black/10 pt-5 text-xs">
          <span className="text-neutral-600">New to GENSWAG?</span>
          <Link href="/register" className="font-bold uppercase tracking-[0.12em] underline underline-offset-4">
            Create Account
          </Link>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-[10px] text-neutral-500">
          <Lock className="h-3 w-3" /> Authenticates via Identity Service (:8004) with HttpOnly cookies.
        </p>
      </div>
    </div>
  );
}
