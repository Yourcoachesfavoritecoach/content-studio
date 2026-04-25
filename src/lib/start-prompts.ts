import type Anthropic from "@anthropic-ai/sdk";
import { UNIVERSAL_VOICE_RULES } from "@/config/voice-template";
import type { Brand } from "@/types";

export type StartFormat = "caption" | "static" | "carousel" | "video";

export function buildClassifierMessages(brainDump: string): {
  system: string;
  user: string;
  tool: Anthropic.Tool;
  toolName: string;
} {
  const system = `You route a content idea to the best Instagram format.

Formats:
- caption: just words. The post itself is text on the user's profile, paired with whatever image they already have. Best for narrative thoughts, stories, lessons that don't need visuals.
- static: a single graphic with a headline and short supporting copy. Best for one big idea, a stat, a quote, or a 3-5 step list.
- carousel: 3-5 swipeable slides. Best when there's a sequence: a problem broken into parts, multiple points, a teaching framework, before/after.
- video: short-form video script (15-60s). Best for owner-first stories, quick teaches the user can deliver on camera, or B-roll with text overlays.

Pick the single best fit. Output through the route_format tool only.`;

  const user = `Idea: ${brainDump.trim()}

Pick the format. Output via route_format.`;

  const tool: Anthropic.Tool = {
    name: "route_format",
    description: "Pick the best content format for this idea.",
    input_schema: {
      type: "object",
      properties: {
        format: {
          type: "string",
          enum: ["caption", "static", "carousel", "video"],
        },
        reason: {
          type: "string",
          description: "One short sentence on why this format fits.",
        },
      },
      required: ["format", "reason"],
    },
  };

  return { system, user, tool, toolName: "route_format" };
}

function brandBlock(brand: Brand): string {
  const banned =
    brand.bannedWords.length > 0
      ? `\n\nBANNED for ${brand.name}:\n${brand.bannedWords.map((w) => `- ${w}`).join("\n")}`
      : "";
  return `Brand: ${brand.name}
Tagline: ${brand.tagline}
Audience: ${brand.audienceDescription}

Brand voice:
${brand.voice}

Default CTA pattern: ${brand.defaultCTA}
Default hashtag set: ${brand.defaultHashtags.join(" ")}${banned}

Universal voice rules:
${UNIVERSAL_VOICE_RULES}`;
}

const OWNER_FIRST = `Owner-first directive: lead with the gym owner's reality. Their time, their decisions, their numbers, their staff. Features (systems, processes, AI, infrastructure) are proof, not the pitch. Never lead with what we built. Lead with what the owner is dealing with.`;

export function buildStaticPostMessages(brand: Brand, brainDump: string): {
  system: string;
  user: string;
  tool: Anthropic.Tool;
  toolName: string;
} {
  const system = `You produce single-image Instagram posts for ${brand.name}.

${brandBlock(brand)}

${OWNER_FIRST}

Pick the best static template for the idea:
- hook: a swipe-stopper headline + a 1-2 sentence subhead. For a strong claim, a hot take, a counter-intuitive truth.
- stat: a single big number with a 1-line label, plus a headline. For a specific number that lands.
- steps: a numbered 3-5 step list with a headline. For a process or framework.
- quote: a short quote (the headline IS the quote) + optional attribution. For a single sharp line.

Headlines are short and direct. No em dashes. Real numbers when relevant. Owner-first.

Output through the build_static_post tool only.`;

  const user = `Idea: ${brainDump.trim()}

Build the static post. Pick the template, write the copy, and write a caption to pair with the post.

The caption is 100-300 words in brand voice. Include 3-5 hashtags from the brand set.

Output via build_static_post.`;

  const tool: Anthropic.Tool = {
    name: "build_static_post",
    description: "Submit a complete static post.",
    input_schema: {
      type: "object",
      properties: {
        template: {
          type: "string",
          enum: ["hook", "stat", "steps", "quote"],
        },
        headline: {
          type: "string",
          description: "Main headline. Short. The thing the eye lands on first.",
        },
        subhead: {
          type: "string",
          description: "1-2 sentence subhead. Required for hook template, optional otherwise.",
        },
        stat: {
          type: "string",
          description: "Required for stat template. The number itself. e.g. '46.2M' or '$80K'.",
        },
        statLabel: {
          type: "string",
          description: "Required for stat template. 1-3 words explaining the number.",
        },
        steps: {
          type: "array",
          items: { type: "string" },
          description: "Required for steps template. 3-5 short steps.",
        },
        attribution: {
          type: "string",
          description: "Optional for quote template. Who said it.",
        },
        caption: {
          type: "string",
          description: "100-300 word caption to pair with the post.",
        },
        hashtags: {
          type: "array",
          items: { type: "string" },
          description: "3-5 hashtags. Each starts with #.",
        },
      },
      required: ["template", "headline", "caption", "hashtags"],
    },
  };

  return { system, user, tool, toolName: "build_static_post" };
}

export function buildCarouselMessages(brand: Brand, brainDump: string): {
  system: string;
  user: string;
  tool: Anthropic.Tool;
  toolName: string;
} {
  const system = `You produce multi-slide Instagram carousels for ${brand.name}.

${brandBlock(brand)}

${OWNER_FIRST}

Slide types available:
- cover: opening slide, sets up the carousel.
- hook: a strong claim or counter-intuitive truth, with 1-2 sentences supporting it.
- list: headline + 3-5 short list items. For frameworks or breakdowns.
- quote: short standalone line with optional attribution.
- cta: closing slide that asks for an action.

Build a 4-6 slide carousel. Open with a cover OR hook. Close with a cta. Body slides mix list, hook, quote based on what fits the idea. Don't repeat the same slide type back-to-back.

Each headline is short and direct. List items are tight (under 12 words each). No em dashes. Real numbers when relevant.

Output through the build_carousel tool only.`;

  const user = `Idea: ${brainDump.trim()}

Build the carousel. 4-6 slides total. Write a caption to pair with the post.

The caption is 100-300 words in brand voice. Include 3-5 hashtags from the brand set.

Output via build_carousel.`;

  const tool: Anthropic.Tool = {
    name: "build_carousel",
    description: "Submit a complete carousel.",
    input_schema: {
      type: "object",
      properties: {
        slides: {
          type: "array",
          minItems: 3,
          maxItems: 8,
          items: {
            type: "object",
            properties: {
              type: {
                type: "string",
                enum: ["cover", "hook", "list", "quote", "cta"],
              },
              headline: { type: "string" },
              subhead: { type: "string" },
              body: { type: "string" },
              items: {
                type: "array",
                items: { type: "string" },
              },
              attribution: { type: "string" },
              cta: { type: "string" },
            },
            required: ["type", "headline"],
          },
        },
        caption: {
          type: "string",
          description: "100-300 word caption to pair with the carousel.",
        },
        hashtags: {
          type: "array",
          items: { type: "string" },
          description: "3-5 hashtags. Each starts with #.",
        },
      },
      required: ["slides", "caption", "hashtags"],
    },
  };

  return { system, user, tool, toolName: "build_carousel" };
}

export function deriveTopicFromBrainDump(brainDump: string): string {
  const trimmed = brainDump.trim();
  if (trimmed.length <= 200) return trimmed;
  return trimmed.slice(0, 197) + "...";
}
