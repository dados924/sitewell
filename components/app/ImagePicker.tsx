"use client";
import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";

/** Picks a photo (camera roll or camera), downsizes it on the device, uploads it. Originals never leave the phone. */
export async function shrink(file: File, max = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((res) => c.toBlob((b) => res(b!), "image/jpeg", 0.84));
}

export function ImagePicker({ kind, label, mediaId, onChange, stock }: { kind: "photo" | "logo" | "screenshot"; label: string; mediaId: string | null; onChange: (id: string) => void; stock?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr("");
    try {
      const blob = await shrink(f, kind === "logo" ? 512 : 1600);
      const fd = new FormData();
      fd.append("file", blob, "upload.jpg"); fd.append("kind", kind); if (stock) fd.append("stock", "1");
      const r = await fetch("/api/media", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      onChange(j.id);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={() => ref.current?.click()} aria-label={`${label}: choose image`}
        className="photo grid size-14 shrink-0 place-items-center overflow-hidden rounded-control border border-dashed border-line-strong text-ink-3 hover:border-violet">
        {busy ? <Loader2 className="size-5 animate-[spin_1s_linear_infinite]" /> : mediaId ? <img src={`/api/media/${mediaId}`} alt="" className="size-full object-cover" /> : <ImagePlus className="size-5" />}
      </button>
      <span className="text-sm font-medium text-ink-2">{label}{err && <span className="block text-critical">{err}</span>}</span>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="sr-only" tabIndex={-1} onChange={(e) => pick(e.target.files?.[0])} />
    </div>
  );
}
