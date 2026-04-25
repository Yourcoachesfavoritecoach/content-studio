import { NextResponse } from "next/server";
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { anthropic, MODELS } from "@/lib/anthropic";
import { getBrand } from "@/lib/brands";
import { buildCaptionMessages } from "@/lib/prompts";
import { buildVideoMessages } from "@/lib/video-prompts";
import {
  buildClassifierMessages,
  buildStaticPostMessages,
  buildCarouselMessages,
  deriveTopicFromBrainDump,
} from "@/lib/start-prompts";
import type { StartFormat } from "@/lib/start-prompts";

export const runtime = "nodejs";
export const maxDuration = 120;

const FORMATS = ["caption", "static", "carousel", "video"] as const;

const RequestSchema = z.object({
  brandId: z.string().min(1),
  brainDump: z.string().min(1).max(4000),
  format: z.enum(["auto", ...FORMATS]),
});

const ClassifierSchema = z.object({
  format: z.enum(FORMATS),
  reason: z.string(),
});

const CaptionVariationSchema = z.object({
  text: z.string().min(1),
  hashtags: z.array(z.string()),
  cta: z.string(),
});

const CaptionToolSchema = z.object({
  short_hook: CaptionVariationSchema,
  story_driven: CaptionVariationSchema,
  direct_teach: CaptionVariationSchema,
});

const StaticToolSchema = z.object({
  template: z.enum(["hook", "stat", "steps", "quote"]),
  headline: z.string().min(1),
  subhead: z.string().optional(),
  stat: z.string().optional(),
  statLabel: z.string().optional(),
  steps: z.array(z.string()).optional(),
  attribution: z.string().optional(),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
});

const CarouselSlideSchema = z.object({
  type: z.enum(["cover", "hook", "list", "quote", "cta"]),
  headline: z.string().min(1),
  subhead: z.string().optional(),
  body: z.string().optional(),
  items: z.array(z.string()).optional(),
  attribution: z.string().optional(),
  cta: z.string().optional(),
});

const CarouselToolSchema = z.object({
  slides: z.array(CarouselSlideSchema).min(3).max(8),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
});

const VideoOverlaySchema = z.object({
  hook: z.string().min(1),
  overlays: z
    .array(z.object({ text: z.string().min(1), timing: z.string().min(1) }))
    .min(1),
  cta: z.string().min(1),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
});

const VideoScriptedSchema = z.object({
  hook: z.string().min(1),
  beats: z.array(z.object({ line: z.string().min(1), note: z.string() })).min(1),
  cta: z.string().min(1),
  caption: z.string().min(1),
  hashtags: z.array(z.string()),
});

type ToolCall = {
  system: string;
  user: string;
  tool: Anthropic.Tool;
  toolName: string;
};

async function runTool(model: string, call: ToolCall, maxTokens = 2048) {
  const response = await anthropic().messages.create({
    model,
    max_tokens: maxTokens,
    system: call.system,
    tools: [call.tool],
    tool_choice: { type: "tool", name: call.toolName },
    messages: [{ role: "user", content: call.user }],
  });
  const block = response.content.find(
    (b): b is Extract<typeof b, { type: "tool_use" }> =>
      b.type === "tool_use" && b.name === call.toolName,
  );
  if (!block) {
    throw new Error("Model did not return structured output.");
  }
  return {
    input: block.input,
    usage: response.usage,
  };
}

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

  const brainDump = parsed.data.brainDump.trim();
  const topic = deriveTopicFromBrainDump(brainDump);

  let format: StartFormat;
  let routeReason: string | undefined;

  try {
    if (parsed.data.format === "auto") {
      const classifier = buildClassifierMessages(brainDump);
      const result = await runTool(MODELS.routine, classifier, 256);
      const validated = ClassifierSchema.safeParse(result.input);
      if (!validated.success) {
        return NextResponse.json(
          { error: "Classifier output failed validation.", issues: validated.error.issues },
          { status: 502 },
        );
      }
      format = validated.data.format;
      routeReason = validated.data.reason;
    } else {
      format = parsed.data.format;
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error calling Anthropic API.";
    const status = message.includes("ANTHROPIC_API_KEY") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }

  try {
    if (format === "caption") {
      const call = buildCaptionMessages({
        brand,
        postType: "static",
        goal: "engagement",
        topic,
        context: brainDump,
      });
      const result = await runTool(MODELS.routine, call);
      const validated = CaptionToolSchema.safeParse(result.input);
      if (!validated.success) {
        return NextResponse.json(
          { error: "Caption output failed validation.", issues: validated.error.issues },
          { status: 502 },
        );
      }
      return NextResponse.json({
        format,
        routeReason,
        brand: { id: brand.id, name: brand.name },
        topic,
        brainDump,
        seed: {
          postType: "static",
          goal: "engagement",
          topic,
          context: brainDump,
        },
        output: validated.data,
      });
    }

    if (format === "static") {
      const call = buildStaticPostMessages(brand, brainDump);
      const result = await runTool(MODELS.strategic, call);
      const validated = StaticToolSchema.safeParse(result.input);
      if (!validated.success) {
        return NextResponse.json(
          { error: "Static output failed validation.", issues: validated.error.issues },
          { status: 502 },
        );
      }
      return NextResponse.json({
        format,
        routeReason,
        brand: { id: brand.id, name: brand.name },
        topic,
        brainDump,
        seed: validated.data,
        output: validated.data,
      });
    }

    if (format === "carousel") {
      const call = buildCarouselMessages(brand, brainDump);
      const result = await runTool(MODELS.strategic, call, 3072);
      const validated = CarouselToolSchema.safeParse(result.input);
      if (!validated.success) {
        return NextResponse.json(
          { error: "Carousel output failed validation.", issues: validated.error.issues },
          { status: 502 },
        );
      }
      return NextResponse.json({
        format,
        routeReason,
        brand: { id: brand.id, name: brand.name },
        topic,
        brainDump,
        seed: validated.data,
        output: validated.data,
      });
    }

    // video
    const mode = "scripted" as const;
    const length = "medium" as const;
    const call = buildVideoMessages({
      brand,
      mode,
      length,
      topic,
      context: brainDump,
    });
    const result = await runTool(MODELS.strategic, call);
    const validated = VideoScriptedSchema.safeParse(result.input);
    if (!validated.success) {
      // fallback try overlay
      const overlay = VideoOverlaySchema.safeParse(result.input);
      if (!overlay.success) {
        return NextResponse.json(
          { error: "Video output failed validation.", issues: validated.error.issues },
          { status: 502 },
        );
      }
      return NextResponse.json({
        format,
        routeReason,
        brand: { id: brand.id, name: brand.name },
        topic,
        brainDump,
        seed: { mode: "overlay", length, topic, context: brainDump },
        output: overlay.data,
      });
    }
    return NextResponse.json({
      format,
      routeReason,
      brand: { id: brand.id, name: brand.name },
      topic,
      brainDump,
      seed: { mode, length, topic, context: brainDump },
      output: validated.data,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error calling Anthropic API.";
    const status = message.includes("ANTHROPIC_API_KEY") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
