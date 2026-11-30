import { Compass, Home } from "lucide-react";
import { ButtonLink } from "@/components/ui/primitives";
import { Mark } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <main id="main" className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-sm">
        <div className="relative mx-auto grid size-24 place-items-center">
          <span aria-hidden className="absolute inset-0 rounded-full border border-violet/40" />
          <span aria-hidden className="absolute inset-3 rounded-full border border-violet/25" />
          <Compass aria-hidden className="size-9 text-violet" strokeWidth={1.6} />
        </div>
        <p className="tabular mt-8 text-sm font-semibold text-ink-3">404</p>
        <h1 className="mt-1 text-3xl font-extrabold">Nothing at this address</h1>
        <p className="mt-3 text-ink-2">The link may be old, or the preview may have ended. Previews only stay up for the days their designer chose.</p>
        <div className="mt-8 flex justify-center gap-2"><ButtonLink href="/" icon={Home}>Go home</ButtonLink></div>
        <div className="mt-10 flex justify-center opacity-60"><Mark size={22} /></div>
      </div>
    </main>
  );
}
