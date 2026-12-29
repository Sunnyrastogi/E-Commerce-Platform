import type React from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-none px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50";
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-[#0E0E10] text-[#F8F7F4] hover:bg-[#26262A]",
    secondary: "bg-[#E11D2E] text-white hover:bg-[#BE1221]",
    outline: "border border-[#0E0E10] bg-transparent text-[#0E0E10] hover:bg-[#0E0E10] hover:text-[#F8F7F4]",
    danger: "bg-red-700 text-white hover:bg-red-800",
    ghost: "bg-transparent text-[#0E0E10] hover:bg-black/5",
  };
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
  className?: string;
}) {
  const tones = {
    neutral: "bg-[#0E0E10] text-[#F8F7F4]",
    accent: "bg-[#E11D2E] text-white",
    success: "bg-emerald-700 text-white",
    warning: "bg-amber-600 text-white",
    danger: "bg-red-700 text-white",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sublabel,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
}) {
  return (
    <div className="border border-neutral-200 bg-white p-5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-neutral-950">{value}</p>
      {sublabel ? <p className="mt-1 text-xs text-neutral-500">{sublabel}</p> : null}
    </div>
  );
}
