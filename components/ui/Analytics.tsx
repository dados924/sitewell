"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Cookieless, first-party page views. No identifiers stored on the device. Honors DNT and GPC. */
export function Analytics() {
  const path = usePathname();
  useEffect(() => {
    const n = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (n.doNotTrack === "1" || n.globalPrivacyControl) return;
    if (/^\/(app|api)/.test(path)) return;
    const ref = document.referrer ? new URL(document.referrer).host : "";
    const body = JSON.stringify({ p: path, r: ref === location.host ? "" : ref });
    if (!navigator.sendBeacon?.("/api/a", new Blob([body], { type: "application/json" })))
      fetch("/api/a", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } }).catch(() => {});
  }, [path]);
  useEffect(() => {
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
