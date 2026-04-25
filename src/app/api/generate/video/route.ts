import { NextResponse } from "next/server";
import { z } from "zod";
import { anthropic, MODELS } from "@/lib/anthropic";
import { getBrand } from "@/lib/brands";
import { buildVideoMessages } from "@/lib/video-prompts";

export const runtime = "nodejs";
export const maxDuration = 120;

const RequestSchema = z.object({
  brandId: z.string().min(1),
  mode: z.enum(["overlay", "scripted"]),
  length: z.enum(["short", "medium", "long"]),
  topic: z.string().min(1).max(500),
  context: z.string().max(2000).optional(),
});

const OverlaySchema = z.object({
  hook: z.string().min(1),
  overlays: z
    .array(z.object({ text: z.string().min(1), timing: z.string().min(1) }))
    .min(1),
  cta: z.string().min(1),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
});

const ScriptedSchema = z.object({
  hook: z.string().min(1),
  beats: z.array(z.object({ line: z.string().min(1), note: z.string() })).min(1),
  cta: z.string().min(1),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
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

  const { system, user, tool, toolName } = buildVideoMessages({
    brand,
    mode: parsed.data.mode,
    length: parsed.data.length,
    topic: parsed.data.topic,
    context: parsed.data.context,
  });

  let response;
  try {
    response = await anthropic().messages.create({
      model: MODELS.strategic,
      max_tokens: 2048,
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

  const validated =
    parsed.data.mode === "overlay"
      ? OverlaySchema.safeParse(toolUse.input)
      : ScriptedSchema.safeParse(toolUse.input);

  if (!validated.success) {
    return NextResponse.json(
      { error: "Model output failed validation.", issues: validated.error.issues },
      { status: 502 },
    );
  }

  return NextResponse.json({
    brand: { id: brand.id, name: brand.name },
    mode: parsed.data.mode,
    length: parsed.data.length,
    output: validated.data,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  });
}
