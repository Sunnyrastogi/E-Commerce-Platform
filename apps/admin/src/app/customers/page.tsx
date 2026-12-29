"use client";

import { SERVICE_URLS } from "@kinetik/frontend-utils";
import { Badge } from "@kinetik/ui";
import { useEffect, useState } from "react";
import { apiRequest, extractList } from "@/lib/serviceApi";

interface CustomerRow {
  full_name: string;
  email: string;
  preferred_country: string;
  preferred_currency: string;
}

export default function CustomersAdminPage() {
  const [live, setLive] = useState(false);
  const [customers, setCustomers] = useState<CustomerRow[]>([
    { full_name: "Aarya Mehta", email: "aarya@example.com", preferred_country: "IN", preferred_currency: "INR" },
    { full_name: "Kabir Nair", email: "kabir@example.com", preferred_country: "GB", preferred_currency: "GBP" },
    { full_name: "Zoya Kapoor", email: "zoya@example.com", preferred_country: "US", preferred_currency: "USD" },
  ]);

  useEffect(() => {
    apiRequest<CustomerRow[] | { results?: CustomerRow[] }>(
      `${SERVICE_URLS.customer}/customers/profiles/`
    ).then((res) => {
      if (res.ok) {
        setLive(true);
        const list = extractList(res.data);
        if (list.length > 0) setCustomers(list);
      }
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight sm:text-3xl">Customers</h1>
          <p className="mt-1 text-xs text-neutral-600">
            Protected by customer-service (:8005) JWT + object-level ownership checks.
          </p>
        </div>
        <Badge tone={live ? "success" : "warning"}>
          {live ? "LIVE CUSTOMER DB (:8005)" : "LOCAL PREVIEW (Start :8005)"}
        </Badge>
      </div>

      <div className="overflow-x-auto border border-black/10 bg-white">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="bg-[#0E0E10] text-[10px] uppercase tracking-[0.14em] text-white">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Market</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/10">
            {customers.map((c) => (
              <tr key={c.email}>
                <td className="px-4 py-3 font-semibold">{c.full_name}</td>
                <td className="px-4 py-3 text-neutral-600">{c.email}</td>
                <td className="px-4 py-3 font-mono">{c.preferred_country} / {c.preferred_currency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
