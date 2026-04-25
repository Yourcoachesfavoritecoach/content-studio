import { NextResponse } from "next/server";
import { z } from "zod";
import { anthropic, MODELS } from "@/lib/anthropic";
import { getBrand } from "@/lib/brands";
import { buildCritiqueMessages } from "@/lib/critique-prompts";

export const runtime = "nodejs";
export const maxDuration = 60;

const RequestSchema = z.object({
  brandId: z.string().min(1),
  kind: z.enum(["caption", "static", "carousel", "video"]),
  content: z.unknown(),
});

const CritiqueSchema = z.object({
  score: z.number().min(0).max(10),
  verdict: z.enum(["publish", "tweak", "rewrite", "scrap"]),
  headline: z.string().min(1),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  improvements: z
    .array(z.object({ target: z.string().min(1), suggestion: z.string().min(1) }))
    .min(1),
});

export async function POST(req: Request) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(payload);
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

  const { system, user, tool, toolName } = buildCritiqueMessages({
    brand,
    kind: parsed.data.kind,
    content: parsed.data.content,
  });

  let response;
  try {
    response = await anthropic().messages.create({
      model: MODELS.strategic,
      max_tokens: 1500,
      system,
      tools: [tool],
      tool_choice: { type: "tool", name: toolName },
      messages: [{ role: "user", content: user }],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error calling Anthropic API.";
    const status = message.includes("ANTHROPIC_API_KEY") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }

  const toolUse = response.content.find(
    (b): b is Extract<typeof b, { type: "tool_use" }> =>
      b.type === "tool_use" && b.name === toolName,
  );

  if (!toolUse) {
    return NextResponse.json(
      { error: "Model did not return structured output." },
      { status: 502 },
    );
  }

  const validated = CritiqueSchema.safeParse(toolUse.input);
  if (!validated.success) {
    return NextResponse.json(
      { error: "Critique output failed validation.", issues: validated.error.issues },
      { status: 502 },
    );
  }

  return NextResponse.json({
    brand: { id: brand.id, name: brand.name },
    kind: parsed.data.kind,
    critique: validated.data,
  });
}
