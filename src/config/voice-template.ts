/**
 * Scaffolding text shown in the brand-form Voice field.
 * Heather replaces the bracketed sections; this becomes the system-prompt
 * voice block fed to Claude on every generation for that brand.
 */
export const VOICE_TEMPLATE = `Brand voice for [brand name]:

Tone: [direct / friendly / clinical / bold / reflective / educational / etc.]

Personality: [describe in 2-3 sentences. What kind of person is this brand if it were a human? What is their background?]

Common topics: [list 3-5 topics this brand covers]

Things this brand never says: [list 3-5]

Example post that sounds like this brand:
[paste a real post or write one]`;

/**
 * Universal voice rules injected into every system prompt across every brand.
 * Per spec section 13.
 */
export const UNIVERSAL_VOICE_RULES = `- Write in active voice, short sentences.
- Lead with the strongest line.
- Never use em dashes. Use periods or colons instead.
- Never use corporate jargon: synergy, leverage as a verb, circle back, touch base, low-hanging fruit, game-changer, paradigm shift, deep dive, unpack, ideate.
- Never use empty motivation: "you got this", "the sky is the limit", "believe in yourself".
- Never start with "I hope this message finds you well" or any version of it.
- "Less expensive" instead of "cheaper".
- Use real numbers and real specifics where possible.
- Sound like an operator who has built things, not a marketer.
- No fake warmth. No filler transitions ("with that being said", "at the end of the day").
- One idea per sentence. One CTA per post.`;

/**
 * Default banned-words list pre-populated when Heather creates a new brand.
 * She can edit per brand.
 */
export const DEFAULT_BANNED_WORDS: string[] = [
  "synergy",
  "circle back",
  "touch base",
  "low-hanging fruit",
  "game-changer",
  "paradigm shift",
  "deep dive",
  "unpack",
  "ideate",
  "I hope this message finds you well",
  "in today's fast-paced world",
  "—",
];
