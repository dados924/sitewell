// Structured JSON logs. Never log secrets or personal data: values are redacted by key and pattern.
type Level = "info" | "warn" | "error";
const SECRET_KEYS = /pass|secret|token|key|auth|cookie|code|email|ip|address|name|body|message/i;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const IPV4 = /\b\d{1,3}(\.\d{1,3}){3}\b/g;

function scrub(v: unknown, depth = 0): unknown {
  if (depth > 4) return "[deep]";
  if (typeof v === "string") return v.replace(EMAIL, "[email]").replace(IPV4, "[ip]").slice(0, 300);
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => scrub(x, depth + 1));
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) out[k] = SECRET_KEYS.test(k) ? "[redacted]" : scrub(val, depth + 1);
    return out;
  }
  return v;
}

function emit(level: Level, event: string, data?: Record<string, unknown>) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...(scrub(data ?? {}) as object) });
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(line);
}

export const log = {
  info: (e: string, d?: Record<string, unknown>) => emit("info", e, d),
  warn: (e: string, d?: Record<string, unknown>) => emit("warn", e, d),
  error: (e: string, err?: unknown, d?: Record<string, unknown>) =>
    emit("error", e, { ...d, err: err instanceof Error ? err.message : String(err ?? "") }),
};
