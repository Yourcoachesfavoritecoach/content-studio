import Anthropic from "@anthropic-ai/sdk";

/**
 * Lazy-instantiated Anthropic client. Phase 1 doesn't call the API yet, but
 * downstream phases will. We don't construct it at module load to avoid
 * crashing dev when ANTHROPIC_API_KEY isn't set.
 */
let _client: Anthropic | null = null;

export function anthropic(): Anthropic {
  if (_client) return _client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local before calling generation routes.",
    );
  }
  _client = new Anthropic({ apiKey });
  return _client;
}

/**
 * Model selection. Routine generation uses Sonnet. Strategic generation
 * (video scripts, hooks, positioning) uses Opus.
 */
export const MODELS = {
  routine: "claude-sonnet-4-6",
  strategic: "claude-opus-4-7",
} as const;

export type ModelKey = keyof typeof MODELS;
