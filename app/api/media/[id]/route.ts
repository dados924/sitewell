import { asService } from "@/lib/db";

/**
 * Serves an image. Media ids are unguessable UUIDs and only appear on pages their owner chose
 * to share (reports, live previews). Served with a strict content type and no sniffing.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const m = await asService((q) => q.one<{ mime: string; bytes: Buffer | Uint8Array }>("select mime, bytes from media where id = $1", [id]));
  if (!m) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(m.bytes), {
    headers: { "content-type": m.mime, "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'" },
  });
}
