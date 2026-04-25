import type Anthropic from "@anthropic-ai/sdk";
import { UNIVERSAL_VOICE_RULES } from "@/config/voice-template";
import type { Brand } from "@/types";

export type CritiqueKind = "caption" | "static" | "carousel" | "video";

const OWNER_FIRST = `Owner-first principle: copy must lead with the gym owner's reality. Their time, their numbers, their decisions. Features (systems, processes, AI, infrastructure) are proof, not the pitch. Feature-first content attracts the wrong client.`;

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

Default CTA pattern: ${brand.defaultCTA}${banned}

Universal voice rules:
${UNIVERSAL_VOICE_RULES}`;
}

const KIND_GUIDE: Record<CritiqueKind, string> = {
  caption:
    "A caption package: short hook, story-driven, direct teach. Each has text, hashtags, CTA. Score the strongest element of the package as the post; flag any variation that's noticeably weaker than the others.",
  static:
    "A single-image post: template (hook/stat/steps/quote), headline, optional supporting fields, plus a paired caption. The headline does the heavy lifting; the caption supports it.",
  carousel:
    "A 4 to 6 slide carousel with mixed slide types and a paired caption. Look at slide-to-slide flow: does the cover earn the swipe, do body slides build, does the close ask for an action without feeling forced.",
  video:
    "A short-form video kit: hook, beats or overlays, CTA, paired caption. The hook in the first 2 seconds is everything. Beats should each carry a specific point.",
};

export function buildCritiqueMessages(input: {
  brand: Brand;
  kind: CritiqueKind;
  content: unknown;
}): {
  system: string;
  user: string;
  tool: Anthropic.Tool;
  toolName: string;
} {
  const { brand, kind, content } = input;

  const system = `You critique social posts against a specific brand voice. You are direct and useful, not nice. You always point at specific lines, not vague critique. You always offer a concrete improvement, not "consider rewriting."

${brandBlock(brand)}

${OWNER_FIRST}

Scoring rubric (0 to 10):
- 9-10: Voice is dead-on. Owner-first. Specific. Real numbers. Strong hook. Would publish.
- 7-8: Voice is right. Minor issues — a soft line, a weak CTA, a missing number. Publish-ready with one tweak.
- 5-6: Voice partially right. Drifts into corporate, hedging, or feature-first. Needs a real rewrite of one or two pieces.
- 3-4: Voice is off. Generic, vague, or features-led. Needs a structural rewrite.
- 0-2: Wrong audience, banned words, em dashes everywhere, or empty.

What you're scoring:
${KIND_GUIDE[kind]}

For each weakness, you write a specific improvement — a literal replacement line or a precise instruction (not "make the headline punchier"). Improvements should be in the brand voice.

Output through the submit_critique tool only.`;

  const user = `Critique this ${kind} post.

Content (JSON):
${JSON.stringify(content, null, 2)}

Score 0-10. List 1-3 strengths. List 1-3 weaknesses. List 2-4 specific improvements with the exact line or instruction Heather should apply. Submit via submit_critique.`;

  const tool: Anthropic.Tool = {
    name: "submit_critique",
    description: "Submit the critique with score, strengths, weaknesses, and concrete improvements.",
    input_schema: {
      type: "object",
      properties: {
        score: {
          type: "number",
          description: "Score from 0 to 10 against the rubric.",
        },
        verdict: {
          type: "string",
          enum: ["publish", "tweak", "rewrite", "scrap"],
          description: "publish = ship as-is. tweak = one or two small fixes. rewrite = significant rework needed. scrap = start over.",
        },
        headline: {
          type: "string",
          description: "One-line summary of the critique. Direct.",
        },
        strengths: {
          type: "array",
          items: { type: "string" },
          description: "1-3 specific strengths. Quote the exact line that's strong when relevant.",
        },
        weaknesses: {
          type: "array",
          items: { type: "string" },
          description: "1-3 specific weaknesses. Quote the exact line that's weak.",
        },
        improvements: {
          type: "array",
          items: {
            type: "object",
            properties: {
              target: {
                type: "string",
                description: "What to change. e.g. 'Headline', 'Slide 2 body', 'CTA', 'short_hook text'.",
              },
              suggestion: {
                type: "string",
                description: "The literal replacement line, or a precise rewrite instruction. In brand voice.",
              },
            },
            required: ["target", "suggestion"],
          },
          minItems: 1,
        },
      },
      required: ["score", "verdict", "headline", "strengths", "weaknesses", "improvements"],
    },
  };

  return { system, user, tool, toolName: "submit_critique" };
}
