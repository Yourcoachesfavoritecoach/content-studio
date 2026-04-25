import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_BYTES = 25 * 1024 * 1024; // 25 MB
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]);

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Body must be multipart/form-data." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing 'file' field." }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File too large (25MB max)." }, { status: 413 });
  }

  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const declaredType = file.type.toLowerCase();
  const isHeic =
    declaredType === "image/heic" ||
    declaredType === "image/heif" ||
    ext === "heic" ||
    ext === "heif";

  if (!isHeic && declaredType && !ACCEPTED.has(declaredType)) {
    return NextResponse.json(
      { error: `Unsupported type: ${declaredType}` },
      { status: 415 },
    );
  }

  const inputBuf = Buffer.from(await file.arrayBuffer());

  let outBuf = inputBuf;
  let outMime = declaredType || "image/jpeg";

  if (isHeic) {
    try {
      const { default: convert } = await import("heic-convert");
      const converted = await convert({
        buffer: inputBuf,
        format: "JPEG",
        quality: 0.92,
      });
      outBuf = Buffer.from(converted);
      outMime = "image/jpeg";
    } catch (err) {
      const message = err instanceof Error ? err.message : "HEIC conversion failed.";
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  const dataUrl = `data:${outMime};base64,${outBuf.toString("base64")}`;
  return NextResponse.json({
    dataUrl,
    mime: outMime,
    bytes: outBuf.byteLength,
    converted: isHeic,
  });
}
