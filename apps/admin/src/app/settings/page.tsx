"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Badge } from "@kinetik/ui";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/serviceApi";

interface AuditEntry {
  id: string;
  actor_email: string;
  action: string;
  created_at: string;
}

export default function SettingsAdminPage() {
  const [liveAudit, setLiveAudit] = useState<AuditEntry[] | null>(null);

  useEffect(() => {
    apiRequest<{ results: AuditEntry[] }>(`${SERVICE_URLS.identity}/identity/audit-logs/`).then(
      (res) => {
        if (res.ok) setLiveAudit(res.data.results ?? []);
      }
    );
  }, []);

  const roles = [
    { code: "SUPER_ADMIN", perms: "All services, RBAC, secrets, billing" },
    { code: "PRODUCT_MANAGER", perms: "Catalog, sizing, variants, media" },
    { code: "INVENTORY_MANAGER", perms: "Warehouses, stock adjustments, transfers" },
    { code: "ORDER_MANAGER", perms: "Order transitions, cancellations, returns" },
    { code: "MARKETING_MANAGER", perms: "Collections, coupons, promotions" },
    { code: "CUSTOMER_SUPPORT", perms: "Orders (read), returns, customer profiles" },
    { code: "ANALYST", perms: "Analytics & reports (read-only)" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">
          Settings, RBAC &amp; Audit Logs
        </h1>
        <Badge tone={liveAudit !== null ? "success" : "warning"}>
          {liveAudit !== null ? "LIVE IDENTITY DB (:8004)" : "LOCAL PREVIEW (Sign In on :8004)"}
        </Badge>
      </div>

      <section className="border border-black/10 bg-white p-5">
        <h2 className="text-xs font-black uppercase tracking-[0.16em]">Payment &amp; Cloud Integrations</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
          <div className="border border-black/10 p-4">
            <p className="font-bold">Razorpay (India)</p>
            <p className="mt-1 text-neutral-600">HMAC-SHA256 webhook verified</p>
            <div className="mt-2"><Badge tone="warning">AWAITING YOUR KEYS</Badge></div>
          </div>
          <div className="border border-black/10 p-4">
            <p className="font-bold">Stripe (International)</p>
            <p className="mt-1 text-neutral-600">Timestamped v1 signature verified</p>
            <div className="mt-2"><Badge tone="warning">AWAITING YOUR KEYS</Badge></div>
          </div>
          <div className="border border-black/10 p-4">
            <p className="font-bold">AWS S3 / LocalStack</p>
            <p className="mt-1 text-neutral-600">boto3 presigned PUT + HEAD check</p>
            <div className="mt-2"><Badge tone="success">ADAPTER READY</Badge></div>
          </div>
        </div>
      </section>

      <section className="overflow-x-auto border border-black/10 bg-white">
        <div className="border-b border-black/10 px-5 py-4">
          <h2 className="text-xs font-black uppercase tracking-[0.16em]">RBAC Roles Matrix (TOTP MFA Supported)</h2>
        </div>
        <table className="w-full min-w-[520px] text-left text-xs">
          <thead className="bg-neutral-100 text-[10px] uppercase tracking-[0.14em] text-neutral-600">
            <tr>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Granted Scope</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {roles.map((r) => (
              <tr key={r.code}>
                <td className="px-5 py-3 font-mono font-bold">{r.code}</td>
                <td className="px-5 py-3 text-neutral-600">{r.perms}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="border border-black/10 bg-white p-5">
        <h2 className="text-xs font-black uppercase tracking-[0.16em]">Security Audit Trail</h2>
        {liveAudit && liveAudit.length > 0 ? (
          <ul className="mt-3 space-y-1.5 font-mono text-[11px] text-neutral-700">
            {liveAudit.slice(0, 15).map((entry) => (
              <li key={entry.id}>
                {new Date(entry.created_at).toLocaleString()} · {entry.actor_email || "system"} ·{" "}
                <strong>{entry.action}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-neutral-500">
            Sign in with a live Admin JWT via <code>identity-service (:8004)</code> to inspect real audit logs.
          </p>
        )}
      </section>
    </div>
  );
}
