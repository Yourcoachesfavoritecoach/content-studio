import { NextResponse } from "next/server";
import { z } from "zod";
import { getBrand } from "@/lib/brands";
import { renderJSXtoPNG } from "@/lib/render/png";
import { renderTemplate, TEMPLATE_IDS } from "@/lib/render/templates";

export const runtime = "nodejs";

const RequestSchema = z.object({
  brandId: z.string().min(1),
  template: z.enum(TEMPLATE_IDS),
  headline: z.string().min(1).max(200),
  subhead: z.string().max(400).optional(),
  stat: z.string().max(20).optional(),
  statLabel: z.string().max(40).optional(),
  steps: z.array(z.string().max(160)).max(5).optional(),
  attribution: z.string().max(80).optional(),
  photoDataUrl: z.string().optional(),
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
    const jsx = renderTemplate({ ...parsed.data, brand });
    const png = await renderJSXtoPNG(jsx);
    return new Response(new Uint8Array(png), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "no-store",
        "X-Width": "1080",
        "X-Height": "1350",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Render failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
