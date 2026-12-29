export function AdminBrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 select-none">
      <span className={`relative inline-flex ${compact ? "h-7 w-9" : "h-9 w-11"} shrink-0 items-center justify-center overflow-hidden`}>
        <img
          src="/images/genswag-emblem.jpg"
          alt="GENSWAG emblem"
          className="h-full w-full scale-[1.48] object-contain invert mix-blend-screen"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display ${compact ? "text-[14px]" : "text-[18px]"} font-bold uppercase tracking-[-0.03em] text-[#F8F7F4]`}
        >
          GEN<span className="font-medium">SWAG</span>
          <span className="text-[#E11D2E]">.</span>
        </span>
        {!compact ? (
          <span className="mt-[2px] text-[7px] font-semibold uppercase tracking-[0.34em] text-neutral-400">
            Commerce OS
          </span>
        ) : null}
      </span>
    </span>
  );
}
