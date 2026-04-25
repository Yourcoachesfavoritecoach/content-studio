import { NextResponse } from "next/server";
import { z } from "zod";
import { createBrand, listBrands } from "@/lib/brands";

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

const brandInputSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().default(""),
  colors: colorsSchema,
  fonts: fontsSchema,
  logoLight: z.string().optional(),
  logoDark: z.string().optional(),
  voice: z.string().min(1),
  bannedWords: z.array(z.string()).default([]),
  defaultHashtags: z.array(z.string()).default([]),
  defaultCTA: z.string().default(""),
  audienceDescription: z.string().default(""),
  driveFolderId: z.string().optional(),
  status: z.enum(["active", "archived"]).optional(),
});

export async function GET() {
  const brands = await listBrands("all");
  return NextResponse.json({ brands });
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = brandInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const brand = await createBrand(parsed.data);
  return NextResponse.json({ brand }, { status: 201 });
}
