import { Car, Coffee, Croissant, Dumbbell, Flower2, MapPin, Navigation, Scale, Scissors, Smile, Store, Utensils, Wrench } from "lucide-react";
import { readableOn, type DemoView } from "@/lib/demo-template";

/** Light field shown when no photo is added yet: soft, out-of-focus brand light. Not a picture of anything. */
const GLYPH: Record<string, typeof Store> = { bakery: Croissant, cafe: Coffee, restaurant: Utensils, salon: Scissors, barber: Scissors, dentist: Smile, car_repair: Car, trades: Wrench, retail: Flower2, fitness: Dumbbell, professional: Scale };
function Field({ v, label }: { v: DemoView; label?: boolean }) {
  const G = GLYPH[v.category] ?? Store;
  return (
    <div className="photo absolute inset-0 grid place-items-center" style={{ background: `radial-gradient(60% 50% at 70% 30%, ${v.accent}cc, transparent 70%), radial-gradient(70% 60% at 20% 80%, ${v.brand}, transparent 75%), #15131a` }}>
      <G aria-hidden className="size-[38%] max-h-48 text-white/25" strokeWidth={0.6} />
      {label && <span className="absolute bottom-3 start-3 rounded-full bg-black/55 px-3 py-1 text-xs font-semibold text-white">Photo slot: add one of yours</span>}
    </div>
  );
}

export function Photo({ v, label }: { v: DemoView; label?: boolean }) {
  if (!v.heroUrl) return <Field v={v} label={label} />;
  return (
    <div className="photo absolute inset-0">
      <img src={v.heroUrl} alt={`${v.name}`} className="size-full object-cover" />
      {v.heroIsStock && <span className="absolute bottom-3 end-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white">Stock photo{v.heroCredit ? `: ${v.heroCredit}` : ""}</span>}
    </div>
  );
}

export function DemoHero({ v, label, compact }: { v: DemoView; label?: boolean; compact?: boolean }) {
  const onBrand = readableOn(v.brand);
  if (v.layout === "centered") {
    return (
      <section className="relative overflow-hidden" style={{ background: v.brand, color: onBrand }}>
        <div className="mx-auto max-w-3xl px-6 pb-10 pt-16 text-center">
          <h1 className="font-serif text-[clamp(2.8rem,11vw,6rem)] font-medium leading-[0.95] tracking-tight">{v.name}</h1>
          <p className="mx-auto mt-5 max-w-[30ch] text-lg opacity-90">{v.tagline}</p>
          <a href="#visit" className="mt-8 inline-flex h-12 items-center rounded-full px-6 font-semibold" style={{ background: v.accent, color: readableOn(v.accent) }}>{v.cta}</a>
        </div>
        <div className="relative mx-auto aspect-[4/3] max-w-3xl overflow-hidden rounded-t-[28px]"><Photo v={v} label={label} /></div>
      </section>
    );
  }
  if (v.layout === "split") {
    return (
      <section className="grid md:min-h-[80vh] md:grid-cols-2" style={{ background: v.brand, color: onBrand }}>
        <div className={`relative md:order-2 md:aspect-auto ${compact ? "aspect-[16/10]" : "aspect-[4/5]"}`}><Photo v={v} label={label} /></div>
        <div className={`flex flex-col justify-end px-6 md:px-12 ${compact ? "pb-8 pt-6" : "pb-12 pt-10"}`}>
          <p className="text-sm opacity-80">{v.city}</p>
          <h1 className="mt-2 font-serif text-[clamp(2.6rem,10vw,5.2rem)] font-medium leading-[0.95] tracking-tight">{v.name}</h1>
          <p className="mt-4 max-w-[32ch] text-lg opacity-90">{v.tagline}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#visit" className="inline-flex h-12 items-center rounded-full px-6 font-semibold" style={{ background: v.accent, color: readableOn(v.accent) }}>{v.cta}</a>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="relative flex min-h-[86svh] items-end overflow-hidden text-white md:min-h-[78vh]">
      <Photo v={v} label={label} />
      <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-transparent" />
      <div className="relative mx-auto w-full max-w-5xl px-6 pb-12">
        <p className="text-sm text-white/80">{v.city}</p>
        <h1 className="mt-2 max-w-[12ch] font-serif text-[clamp(3rem,13vw,7rem)] font-medium leading-[0.92] tracking-tight">{v.name}</h1>
        <p className="mt-4 max-w-[32ch] text-lg text-white/90">{v.tagline}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href="#visit" className="inline-flex h-12 items-center rounded-full px-6 font-semibold" style={{ background: v.brand, color: readableOn(v.brand) }}>{v.cta}</a>
          {v.mapsUrl && <a href={v.mapsUrl} rel="noopener" target="_blank" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/40 px-5 font-semibold text-white"><Navigation className="size-4" />Directions</a>}
        </div>
      </div>
    </section>
  );
}

export function DemoSite({ v, label, member }: { v: DemoView; label?: boolean; member: string }) {
  return (
    <div className="bg-[#faf8f4] text-[#16141b]" style={{ ["--b" as string]: v.brand }}>
      <DemoHero v={v} label={label} />
      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="font-serif text-3xl">What we do</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-3">
          {v.services.map((s, i) => (
            <li key={s} className="border-t-2 pt-4" style={{ borderColor: i === 0 ? v.brand : "#16141b1f" }}>
              <p className="text-lg font-semibold">{s}</p>
            </li>
          ))}
        </ul>
      </section>
      <section id="visit" className="mx-auto max-w-5xl px-6 pb-20">
        <div className="rounded-[28px] p-8" style={{ background: v.brand, color: readableOn(v.brand) }}>
          <h2 className="font-serif text-3xl">Visit</h2>
          <p className="mt-3 flex items-start gap-2 text-lg"><MapPin className="mt-1 size-5 shrink-0" />{[v.address, v.city].filter(Boolean).join(", ") || v.city}</p>
          {v.mapsUrl && <a href={v.mapsUrl} rel="noopener" target="_blank" className="mt-6 inline-flex h-12 items-center gap-2 rounded-full px-6 font-semibold" style={{ background: v.accent, color: readableOn(v.accent) }}><Navigation className="size-4" />Get directions</a>}
        </div>
      </section>
      <footer className="border-t border-black/10 px-6 py-8 text-center text-sm text-black/60">© {new Date().getFullYear()} {v.name}. Preview designed by {member}.</footer>
    </div>
  );
}
