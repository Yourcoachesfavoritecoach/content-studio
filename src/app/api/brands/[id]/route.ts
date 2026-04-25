import { NextResponse } from "next/server";
import { z } from "zod";
import { archiveBrand, deleteBrand, getBrand, updateBrand } from "@/lib/brands";

const colorsSchema = z.object({
  primary: z.string().min(1),
  secondary: z.string().min(1),
  accent: z.string().min(1),
  background: z.string().min(1),
  text: z.string().min(1),
});

const fontsSchema = z.object({
  heading: z.string().min(1),
  body: z.string().min(1),
});

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  tagline: z.string().optional(),
  colors: colorsSchema.optional(),
  fonts: fontsSchema.optional(),
  logoLight: z.string().optional(),
  logoDark: z.string().optional(),
  voice: z.string().min(1).optional(),
  bannedWords: z.array(z.string()).optional(),
  defaultHashtags: z.array(z.string()).optional(),
  defaultCTA: z.string().optional(),
  audienceDescription: z.string().optional(),
  driveFolderId: z.string().optional(),
  status: z.enum(["active", "archived"]).optional(),
});

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const brand = await getBrand(id);
  if (!brand) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ brand });
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  if (typeof body.archived === "boolean") {
    const result = await archiveBrand(id, body.archived);
    if (!result) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ brand: result });
  }

  const updated = await updateBrand(id, parsed.data);
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ brand: updated });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  try {
    const ok = await deleteBrand(id);
    if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
