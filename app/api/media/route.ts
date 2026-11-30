import { fail, member, ok } from "@/lib/http";
import { asUser } from "@/lib/db";
import { limit } from "@/lib/rate-limit";

const MAX = 1_500_000;
const MAGIC: [string, number[]][] = [["image/jpeg", [0xff, 0xd8, 0xff]], ["image/png", [0x89, 0x50, 0x4e, 0x47]], ["image/webp", [0x52, 0x49, 0x46, 0x46]]];

/** Uploads a photo the member took (or a clearly marked stock photo). Images are downsized on the device first. */
export const POST = member(async (req, m) => {
  if (!(await limit(`media:${m.userId}`, 120, 3600)).ok) return fail(429, "Upload limit reached for this hour.");
  const fd = await req.formData();
  const file = fd.get("file");
  const kind = String(fd.get("kind"));
  if (!(file instanceof Blob) || !["photo", "logo", "screenshot"].includes(kind)) return fail(400, "Choose an image.");
  if (file.size > MAX) return fail(413, "That image is too large. Try a smaller one.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = MAGIC.find(([, sig]) => sig.every((b, i) => bytes[i] === b))?.[0];
  if (!mime) return fail(415, "Use a JPEG, PNG or WebP image.");
  const row = await asUser(m.userId, (q) => q.one<{ id: string }>(
    "insert into media(kind, mime, bytes, is_stock, credit) values ($1, $2, $3, $4, $5) returning id",
    [kind, mime, bytes, fd.get("stock") === "1", String(fd.get("credit") ?? "").slice(0, 80)],
  ));
  return ok({ id: row!.id });
});
