"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Button } from "@kinetik/ui";
import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${SERVICE_URLS.identity}/identity/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, mfa_code: mfaCode }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          user: { email: string; roles: string[] };
          access_token?: string;
        };
        window.localStorage.setItem(
          "kinetik-admin-session",
          JSON.stringify({
            email: data.user.email,
            role: data.user.roles[0] ?? "ADMIN",
            accessToken: data.access_token ?? "",
          })
        );
        router.push("/");
        return;
      }
      if (res.status === 401) {
        setError("Invalid credentials or MFA code.");
        return;
      }
      throw new Error("offline");
    } catch {
      setError(
        "identity-service (:8004) is not running. Start it and run seed_admin to obtain a live JWT token for publishing to PostgreSQL."
      );
      window.localStorage.setItem(
        "kinetik-admin-session",
        JSON.stringify({ email: email || "admin@genswag.in", role: "SUPER_ADMIN (PREVIEW)" })
      );
      return;
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0E0E10] p-4">
      <div className="w-full max-w-md border border-white/10 bg-white p-6 sm:p-10">
        <div className="flex items-center gap-2 text-[#E11D2E]">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-[10px] font-black uppercase tracking-[0.2em]">RBAC + MFA</span>
        </div>
        <h1 className="mt-3 text-2xl font-black uppercase tracking-tight">GENSWAG OPS Sign In</h1>
        <p className="mt-1 text-xs text-neutral-600">
          Privileged admin portal protected by Identity Service (:8004).
        </p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@genswag.in"
            className="w-full border border-black/20 px-3 py-2.5 text-sm"
          />
          <input
            required
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full border border-black/20 px-3 py-2.5 text-sm"
          />
          <input
            value={mfaCode}
            onChange={(e) => setMfaCode(e.target.value)}
            placeholder="6-digit MFA code (if enabled)"
            maxLength={6}
            className="w-full border border-black/20 px-3 py-2.5 font-mono text-sm tracking-widest"
          />
          {error ? <p className="text-xs font-semibold text-red-700">{error}</p> : null}
          <Button type="submit" disabled={loading} className="w-full py-3.5">
            {loading ? "Verifying..." : "Sign In to Admin"}
          </Button>
        </form>
      </div>
    </div>
  );
}
