import type Anthropic from "@anthropic-ai/sdk";
import { UNIVERSAL_VOICE_RULES } from "@/config/voice-template";
import type { Brand } from "@/types";

export type VideoMode = "overlay" | "scripted";
export type VideoLength = "short" | "medium" | "long";

const LENGTH_NOTES: Record<VideoLength, string> = {
  short: "15 seconds. Hook + one point + CTA. No fluff.",
  medium: "30 seconds. Hook + 2-3 points + CTA. Each beat earns its time.",
  long: "60 seconds. Hook + 4-5 points + CTA. Treat it like a tight monologue.",
};

const OVERLAY_COUNT: Record<VideoLength, string> = {
  short: "3 overlays total",
  medium: "4-5 overlays total",
  long: "6-8 overlays total",
};

export type VideoInput = {
  brand: Brand;
  mode: VideoMode;
  length: VideoLength;
  topic: string;
  context?: string;
};

export function buildVideoMessages(input: VideoInput): {
  system: string;
  user: string;
  tool: Anthropic.Tool;
  toolName: string;
} {
  const { brand, mode, length, topic, context } = input;

  const bannedWordsBlock =
    brand.bannedWords.length > 0
      ? `\n\nBANNED — never use these words or phrases for ${brand.name}:\n${brand.bannedWords.map((w) => `- ${w}`).join("\n")}`
      : "";

  const system = `You write short-form video content for ${brand.name}.

Tagline: ${brand.tagline}

Audience: ${brand.audienceDescription}

Brand voice:
${brand.voice}

Default CTA pattern (you can adapt, but stay in this spirit): ${brand.defaultCTA}

Default hashtag set (always include at least 3, may add 1-2 more relevant ones):
${brand.defaultHashtags.join(" ")}${bannedWordsBlock}

Universal voice rules — apply to every line:
${UNIVERSAL_VOICE_RULES}

Owner-first, not feature-first. Lead with the operator's reality, not the system. Features are proof, not the pitch.

You output through the submit_video tool only. Never write conversational replies. Never explain your reasoning.`;

  const contextBlock = context?.trim() ? `\nExtra context: ${context.trim()}` : "";

  const userOverlay = `Plan an overlay-style video. The creator films b-roll or action footage. You write the on-screen text overlays that carry the message.

Topic: ${topic}
Length: ${length} — ${LENGTH_NOTES[length]}
Overlays: ${OVERLAY_COUNT[length]}${contextBlock}

Return:
- hook: the very first text overlay, on screen for the first 3 seconds. Stops the scroll.
- overlays: ordered array. Each overlay has a "text" (max 80 chars, ALL CAPS optional but use sparingly), and a "timing" string like "0:00-0:03". Timings must be sequential and fit inside the total length.
- cta: the closing on-screen text. One line. Tells the viewer the next step.
- caption: the post caption (200-400 chars). Reads after the watch. Do NOT repeat the overlays verbatim. Extend the lesson or give context.
- hashtags: array of hashtag strings starting with #.

Submit via the submit_video tool.`;

  const userScripted = `Write a talking-head script. The creator looks into camera and delivers it.

Topic: ${topic}
Length: ${length} — ${LENGTH_NOTES[length]}${contextBlock}

Return:
- hook: the first sentence. On camera, first 3 seconds. Stops the scroll. Conversational, not slogan-y.
- beats: ordered array of 2-5 script beats. Each beat has a "line" (one or two sentences delivered on camera) and a "note" (optional direction like "pause" or "look off camera" — leave empty if none). These are the body of the script.
- cta: the closing line. One short sentence, single action.
- caption: the post caption (200-400 chars). Read after the watch. Do NOT repeat the script verbatim. Extend the lesson or give context.
- hashtags: array of hashtag strings starting with #.

Submit via the submit_video tool.`;

  const tool: Anthropic.Tool =
    mode === "overlay"
      ? {
          name: "submit_video",
          description: "Submit the overlay-video plan.",
          input_schema: {
            type: "object",
            properties: {
              hook: { type: "string", description: "First overlay (3s)." },
              overlays: {
                type: "array",
                description: "Ordered overlays with timings.",
                items: {
                  type: "object",
                  properties: {
                    text: { type: "string" },
                    timing: {
                      type: "string",
                      description: 'Range like "0:00-0:03".',
                    },
                  },
                  required: ["text", "timing"],
                },
              },
              cta: { type: "string", description: "Closing overlay." },
              caption: { type: "string" },
              hashtags: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: ["hook", "overlays", "cta", "caption", "hashtags"],
          },
        }
      : {
          name: "submit_video",
          description: "Submit the talking-head script.",
          input_schema: {
            type: "object",
            properties: {
              hook: { type: "string", description: "First on-camera line (3s)." },
              beats: {
                type: "array",
                description: "Ordered script beats.",
                items: {
                  type: "object",
                  properties: {
                    line: { type: "string" },
                    note: {
                      type: "string",
                      description:
                        'Optional direction (e.g. "pause", "look off camera"). Empty string if none.',
                    },
                  },
                  required: ["line", "note"],
                },
              },
              cta: { type: "string", description: "Closing line." },
              caption: { type: "string" },
              hashtags: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: ["hook", "beats", "cta", "caption", "hashtags"],
          },
        };

  return {
    system,
    user: mode === "overlay" ? userOverlay : userScripted,
    tool,
    toolName: "submit_video",
  };
}
