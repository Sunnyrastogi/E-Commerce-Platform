"use client";

import { Button } from "@kinetik/ui";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E11D2E]">
        Temporary Glitch
      </p>
      <h1 className="font-display mt-2 text-3xl font-bold uppercase tracking-tight">
        Something Went Wrong
      </h1>
      <p className="mt-2 text-xs text-neutral-600">
        Please try again. Your bag and account remain safe.
      </p>
      <Button onClick={reset} className="mt-6">Try Again</Button>
    </div>
  );
}
