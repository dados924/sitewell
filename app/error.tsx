"use client";
import { RotateCcw, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="grid min-h-[70dvh] place-items-center px-6 text-center">
      <div className="max-w-sm">
        <ServerCrash aria-hidden className="mx-auto size-10 text-violet" strokeWidth={1.6} />
        <p className="tabular mt-6 text-sm font-semibold text-ink-3">500</p>
        <h1 className="mt-1 text-3xl font-extrabold">This page didn't load</h1>
        <p className="mt-3 text-ink-2">Something failed on our side. Your data is safe. Try again, and if it keeps happening, quote the code below.</p>
        <Button className="mt-8" icon={RotateCcw} onClick={reset}>Try again</Button>
        {error.digest && <p className="tabular mt-6 text-xs text-ink-3">Code {error.digest}</p>}
      </div>
    </main>
  );
}
