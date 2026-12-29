export function BrandLogo({
  tone = "dark",
  size = "md",
  showTagline = false,
}: {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}) {
  const textColor = tone === "light" ? "text-[#F8F7F4]" : "text-[#0B0B0D] dark:text-[#F4F3EF]";
  const emblemSize = size === "sm" ? "h-8 w-10" : size === "lg" ? "h-12 w-14" : "h-9 w-11";
  const wordClass =
    size === "sm"
      ? "text-[16px] tracking-[-0.03em]"
      : size === "lg"
        ? "text-[28px] tracking-[-0.04em]"
        : "text-[21px] tracking-[-0.035em]";

  return (
    <span className="inline-flex items-center gap-1.5 select-none">
      {/* Iconic falcon-wing lightning-bolt emblem — crisp blend on both light & dark themes */}
      <span className={`relative inline-flex ${emblemSize} shrink-0 items-center justify-center overflow-hidden`}>
        <img
          src="/images/genswag-emblem.jpg"
          alt="GENSWAG emblem"
          className={`h-full w-full scale-[1.48] object-contain ${
            tone === "light"
              ? "invert mix-blend-screen"
              : "mix-blend-multiply dark:invert dark:mix-blend-screen"
          }`}
        />
      </span>

      <span className="flex flex-col leading-none">
        <span className={`font-display font-bold uppercase ${wordClass} ${textColor}`}>
          GEN<span className="font-medium">SWAG</span>
          <span className="text-[#E11D2E]">.</span>
        </span>
        {showTagline ? (
          <span
            className={`mt-[2px] text-[7px] font-semibold uppercase tracking-[0.38em] ${
              tone === "light" ? "text-neutral-400" : "text-neutral-500"
            }`}
          >
            Athleisure
          </span>
        ) : null}
      </span>
    </span>
  );
}
