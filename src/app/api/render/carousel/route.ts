import { NextResponse } from "next/server";
import { z } from "zod";
import { getBrand } from "@/lib/brands";
import { renderCarousel } from "@/lib/render/carousel";
import { SLIDE_TYPES } from "@/lib/render/carousel-types";

export const runtime = "nodejs";
export const maxDuration = 120;

const SlideSchema = z.object({
  type: z.enum(SLIDE_TYPES),
  headline: z.string().min(1).max(240),
  subhead: z.string().max(400).optional(),
  body: z.string().max(500).optional(),
  items: z.array(z.string().max(200)).max(6).optional(),
  attribution: z.string().max(80).optional(),
  cta: z.string().max(80).optional(),
});

const RequestSchema = z.object({
  brandId: z.string().min(1),
  slides: z.array(SlideSchema).min(1).max(10),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body must be JSON." }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request.", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const brand = await getBrand(parsed.data.brandId);
  if (!brand) {
    return NextResponse.json({ error: "Brand not found." }, { status: 404 });
  }

  try {
    const result = await renderCarousel({ brand, slides: parsed.data.slides });
    return NextResponse.json({
      brand: { id: brand.id, name: brand.name },
      totalSlides: result.totalSlides,
      bookendApplied: result.bookendApplied,
      slides: result.pngs.map((png) => ({
        dataUrl: `data:image/png;base64,${png.toString("base64")}`,
        bytes: png.byteLength,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Render failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
