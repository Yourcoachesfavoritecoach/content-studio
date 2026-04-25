import type Anthropic from "@anthropic-ai/sdk";
import { UNIVERSAL_VOICE_RULES } from "@/config/voice-template";
import type { Brand } from "@/types";

export type PostType = "static" | "carousel" | "video" | "reel" | "story";
export type CaptionGoal = "engagement" | "save" | "click" | "share";

const POST_TYPE_NOTES: Record<PostType, string> = {
  static: "Single image. The caption carries weight — readers stop on the image, then read.",
  carousel: "Multi-slide swipeable post. Caption complements the slides, not duplicates them.",
  video: "Short video (Reel/Short). Caption is read AFTER the watch — give context or extend the lesson.",
  reel: "Short video (Reel/Short). Caption is read AFTER the watch — give context or extend the lesson.",
  story: "24-hour ephemeral post. Caption is short and conversational. Often a question.",
};

const GOAL_NOTES: Record<CaptionGoal, string> = {
  engagement:
    "Get comments and DMs. Lead with a hook that makes the reader want to respond. Ask a sharp question or make a claim that begs a reply.",
  save: "Get the post saved for later. Promise utility. Structure the post so it reads like a reference.",
  click: "Get the click. Build curiosity to a specific next step. Single CTA. No competing actions.",
  share:
    "Get shared. Make the reader think 'someone needs to see this.' Universal-truth framing or insider perspective.",
};

const FORMATS = {
  short_hook:
    "Under 100 characters. Single line. Designed to stop the swipe. No hashtags inside the line, no CTA inside the line — those go in the separate hashtags + cta fields.",
  story_driven:
    "200 to 400 words. Narrative arc — setup, turn, lesson. Use line breaks between beats. First-person if it fits the brand voice.",
  direct_teach:
    "Educational. 150 to 350 words. Structured with line breaks between points. Reads like a useful reference. Numbered or bulleted only if the content asks for it.",
};

export type CaptionInput = {
  brand: Brand;
  postType: PostType;
  goal: CaptionGoal;
  topic: string;
  context?: string;
};

export function buildCaptionMessages(input: CaptionInput): {
  system: string;
  user: string;
  tool: Anthropic.Tool;
  toolName: string;
} {
  const { brand, postType, goal, topic, context } = input;

  const bannedWordsBlock =
    brand.bannedWords.length > 0
      ? `\n\nBANNED — never use these words or phrases for ${brand.name}:\n${brand.bannedWords.map((w) => `- ${w}`).join("\n")}`
      : "";

  const system = `You write social media captions for ${brand.name}.

Tagline: ${brand.tagline}

Audience: ${brand.audienceDescription}

Brand voice:
${brand.voice}

Default CTA pattern (you can adapt, but stay in this spirit): ${brand.defaultCTA}

Default hashtag set (always include at least 3 of these, you may add 1-2 more relevant ones if helpful):
${brand.defaultHashtags.join(" ")}${bannedWordsBlock}

Universal voice rules — apply to every caption:
${UNIVERSAL_VOICE_RULES}

You output through the submit_captions tool only. Never write conversational replies. Never explain your reasoning.`;

  const contextBlock = context?.trim() ? `\nExtra context: ${context.trim()}` : "";

  const user = `Generate three caption variations for this post.

Topic: ${topic}
Post type: ${postType} — ${POST_TYPE_NOTES[postType]}
Goal: ${goal} — ${GOAL_NOTES[goal]}${contextBlock}

Return three variations:
1. short_hook — ${FORMATS.short_hook}
2. story_driven — ${FORMATS.story_driven}
3. direct_teach — ${FORMATS.direct_teach}

Each variation includes its own text, hashtags array, and cta. The text field must NOT include the hashtags or the CTA — those are separate fields. The CTA is one short line, single action.

Submit via the submit_captions tool.`;

  const tool: Anthropic.Tool = {
    name: "submit_captions",
    description: "Submit the three caption variations.",
    input_schema: {
      type: "object",
      properties: {
        short_hook: {
          type: "object",
          description: "Under-100-char swipe-stopper.",
          properties: {
            text: { type: "string" },
            hashtags: {
              type: "array",
              items: { type: "string" },
              description: "Hashtag strings, each starting with #.",
            },
            cta: { type: "string" },
          },
          required: ["text", "hashtags", "cta"],
        },
        story_driven: {
          type: "object",
          description: "200-400 word narrative caption.",
          properties: {
            text: { type: "string" },
            hashtags: {
              type: "array",
              items: { type: "string" },
            },
            cta: { type: "string" },
          },
          required: ["text", "hashtags", "cta"],
        },
        direct_teach: {
          type: "object",
          description: "Educational caption, 150-350 words.",
          properties: {
            text: { type: "string" },
            hashtags: {
              type: "array",
              items: { type: "string" },
            },
            cta: { type: "string" },
          },
          required: ["text", "hashtags", "cta"],
        },
      },
      required: ["short_hook", "story_driven", "direct_teach"],
    },
  };

  return { system, user, tool, toolName: "submit_captions" };
}
