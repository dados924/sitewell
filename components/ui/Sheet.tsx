"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

/**
 * Liquid-glass sheet that slides over content with a spring. Drag the grabber down to dismiss.
 * Transform-only animation keeps it at 60fps on iPhone. Esc closes; focus moves in and returns.
 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      back.current = document.activeElement as HTMLElement;
      requestAnimationFrame(() => requestAnimationFrame(() => { setShown(true); ref.current?.focus(); }));
      document.documentElement.style.overflow = "hidden";
    } else {
      document.documentElement.style.overflow = "";
      setShown(false);
      back.current?.focus?.();
      const t = setTimeout(() => setMounted(false), 450);
      return () => clearTimeout(t);
    }
  }, [open]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && open && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);

  if (!mounted) return null;
  const visible = open && shown;
  return (
    <div className="fixed inset-0 z-50" aria-hidden={!open}>
      <div onClick={onClose} className="absolute inset-0 bg-black/50 transition-opacity duration-300" style={{ opacity: visible ? 1 : 0 }} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="glass-heavy rim absolute inset-x-0 bottom-0 mx-auto flex max-h-[92dvh] max-w-xl flex-col rounded-t-sheet outline-none sm:bottom-4 sm:rounded-sheet"
        style={{
          transform: visible ? `translate3d(0, ${drag}px, 0)` : "translate3d(0, 105%, 0)",
          transition: start.current === null ? "transform 520ms var(--ease-spring)" : "none",
        }}
      >
        <div
          className="flex cursor-grab touch-none items-center justify-between px-5 pb-2 pt-3"
          onPointerDown={(e) => { start.current = e.clientY; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => start.current !== null && setDrag(Math.max(0, e.clientY - start.current))}
          onPointerUp={() => { const d = drag; start.current = null; setDrag(0); if (d > 120) onClose(); }}
        >
          <span className="w-11" />
          <span aria-hidden className="h-1.5 w-10 rounded-chip bg-line-strong" />
          <button onClick={onClose} aria-label="Close" className="grid size-11 place-items-center rounded-full text-ink-2 hover:bg-line">
            <X className="size-5" />
          </button>
        </div>
        <h2 className="px-6 pb-2 text-xl font-bold">{title}</h2>
        <div className="overflow-y-auto overscroll-contain px-6 pb-safe">{children}</div>
      </div>
    </div>
  );
}
