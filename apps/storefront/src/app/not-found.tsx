import { Button } from "@kinetik/ui";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="font-display text-7xl font-bold text-[#E11D2E]">404</p>
      <h1 className="font-display mt-3 text-2xl font-bold uppercase tracking-tight">
        Drop Not Found
      </h1>
      <p className="mt-2 text-xs text-neutral-600">
        This piece may have sold out or moved. Explore the latest GENSWAG lineup.
      </p>
      <div className="mt-7 flex gap-3">
        <Link href="/shop"><Button>Shop All Drops</Button></Link>
        <Link href="/"><Button variant="outline">Back Home</Button></Link>
      </div>
    </div>
  );
}
