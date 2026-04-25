import { NextResponse } from "next/server";
import { z } from "zod";
import { getBrand } from "@/lib/brands";
import { createLibraryItem, listLibraryItems } from "@/lib/library";
import type { LibraryItemKind } from "@/types/library";

export const runtime = "nodejs";

const KINDS = ["caption", "static", "carousel", "video"] as const;

const SaveSchema = z.object({
  kind: z.enum(KINDS),
  brandId: z.string().min(1),
  title: z.string().min(1).max(200),
  topic: z.string().max(500).optional(),
  payload: z.unknown(),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const brandId = url.searchParams.get("brandId") ?? undefined;
  const kindParam = url.searchParams.get("kind");
  const kind = kindParam && (KINDS as readonly string[]).includes(kindParam)
    ? (kindParam as LibraryItemKind)
    : undefined;

  const items = await listLibraryItems({ brandId, kind });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = SaveSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const brand = await getBrand(parsed.data.brandId);
  if (!brand) {
    return NextResponse.json({ error: "Brand not found." }, { status: 404 });
  }

  const item = await createLibraryItem({
    kind: parsed.data.kind,
    brandId: brand.id,
    brandName: brand.name,
    title: parsed.data.title,
    topic: parsed.data.topic,
    payload: parsed.data.payload,
  });

  return NextResponse.json({ item });
}
