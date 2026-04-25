import { kv } from "./kv";
import { createBrand } from "./brands";
import type { BrandInput } from "@/types";

const BRANDS_INDEX = "brands:index";
const SEED_FLAG = "brands:seeded";

/**
 * Seeds the four starter brands on first run.
 * Called from a server-side bootstrap path. After seeding, all brand changes
 * happen through the UI. This function is idempotent.
 */
export async function seedBrandsIfEmpty(): Promise<{ seeded: boolean; count: number }> {
  const flagged = await kv.get<boolean>(SEED_FLAG);
  if (flagged) return { seeded: false, count: 0 };

  const existing = await kv.smembers(BRANDS_INDEX);
  if (existing.length > 0) {
    await kv.set(SEED_FLAG, true);
    return { seeded: false, count: existing.length };
  }

  for (const seed of SEED_BRANDS) {
    await createBrand(seed);
  }
  await kv.set(SEED_FLAG, true);
  return { seeded: true, count: SEED_BRANDS.length };
}

const SEED_BRANDS: BrandInput[] = [
  {
    id: "the-coaching-dept",
    name: "The Coaching Dept.",
    tagline: "Profit Favors the Decisive.",
    colors: {
      primary: "#F56600",
      secondary: "#522D80",
      accent: "#FF6B00",
      background: "#1A1A1A",
      text: "#FFFFFF",
    },
    fonts: { heading: "Barlow Condensed", body: "Inter" },
    voice: `Brand voice for The Coaching Dept.:

Tone: Direct, operator-driven, no fluff.

Personality: Sounds like a sharp coach who has built and exited businesses. Short sentences. Active voice. Teaches with structure. Names real numbers and real situations.

Common topics: gym ops, sales, retention, leadership, profitability

Things this brand never says: "cheaper" (use "less expensive"), em dashes, "synergy", "leverage" as a verb, "circle back"

Example post that sounds like this brand:
The owners I see win do one thing differently. They make decisions in days, not months. Profit favors the decisive.`,
    bannedWords: [
      "cheaper",
      "I hope this finds you well",
      "—",
      "synergy",
      "leverage",
      "circle back",
      "low-hanging fruit",
      "game-changer",
      "in today's fast-paced world",
    ],
    defaultHashtags: [
      "#GymOwners",
      "#GymBusiness",
      "#FitnessBusiness",
      "#TheCoachingDept",
      "#ProfitFavorsTheDecisive",
    ],
    defaultCTA: "Comment PROFIT and I'll send you the breakdown.",
    audienceDescription:
      "Gym owners doing $20K-$200K/month who are tired of chasing leads and want operational clarity.",
    // TODO: confirm
    driveFolderId: undefined,
  },
  {
    id: "dave-dunham",
    name: "Dave Dunham",
    // TODO: confirm
    tagline: "Built it. Lived it. Teaching it.",
    colors: {
      primary: "#1A1A1A",
      secondary: "#F56600",
      accent: "#522D80",
      background: "#FFFFFF",
      text: "#1A1A1A",
    },
    fonts: { heading: "Barlow Condensed", body: "Inter" },
    voice: `Brand voice for Dave Dunham:

Tone: First person. Personal stories. Football, family, faith, lessons earned the hard way. Reflective when the topic warrants it. Slightly hard-edged.

Personality: An owner-operator who has built real things and is willing to say what most people won't. Speaks like a coach to other operators.

Common topics: gym ownership lessons, family, faith, football, decisions made under pressure

Things this brand never says: "guru", "thought leader", "transformation", em dashes, corporate jargon

Example post that sounds like this brand:
The day I decided to fire myself from the floor was the day my business started growing. I wasn't the bottleneck for fun. I was the bottleneck because I refused to trust the systems I built.`,
    bannedWords: [
      "cheaper",
      "I hope this finds you well",
      "—",
      "synergy",
      "leverage",
      "circle back",
      "guru",
      "thought leader",
      "transformation",
    ],
    defaultHashtags: ["#DaveDunham", "#GymOwnerLife", "#OperatorMindset", "#BuildersOnly"],
    defaultCTA: "DM me if this hit.",
    audienceDescription: "Owner-operators who want truth more than tactics.",
    // TODO: confirm
    driveFolderId: undefined,
  },
  {
    id: "maxlife-md",
    name: "MaxLife MD",
    // TODO: confirm
    tagline: "Live longer. Live stronger.",
    colors: {
      // TODO: confirm
      primary: "#0A2540",
      secondary: "#14B8A6",
      accent: "#F59E0B",
      background: "#FFFFFF",
      text: "#0A2540",
    },
    fonts: { heading: "Inter", body: "Inter" },
    voice: `Brand voice for MaxLife MD:

Tone: Confident, clinical-credible, accessible.

Personality: Translates medical concepts for everyday adults. No bro-science. No hype. Speaks like a trusted physician who happens to be an excellent communicator.

Common topics: GLP-1, peptides, hormone optimization, longevity, metabolic health

Things this brand never says: "magic", "miracle", "shred", "bro", "alpha"

Example post that sounds like this brand:
GLP-1 medications work because they slow gastric emptying and increase satiety. They are not magic. They are leverage. The people who win on them combine the medication with strength training and protein.`,
    bannedWords: [
      "magic",
      "miracle",
      "shred",
      "bro",
      "alpha",
      "—",
      "I hope this finds you well",
    ],
    defaultHashtags: ["#MaxLifeMD", "#GLP1", "#Peptides", "#Telehealth", "#Longevity"],
    defaultCTA: "Book a free consult — link in bio.",
    audienceDescription:
      "Adults 35-65 interested in metabolic health, weight loss, and longevity.",
    // TODO: confirm
    driveFolderId: undefined,
  },
  {
    id: "strx-fd",
    name: "STRX FD",
    // TODO: confirm
    tagline: "The creative operating system for gym owners.",
    colors: {
      // TODO: confirm
      primary: "#000000",
      secondary: "#F56600",
      accent: "#FFFFFF",
      background: "#0A0A0A",
      text: "#FFFFFF",
    },
    fonts: { heading: "Inter", body: "Inter" },
    voice: `Brand voice for STRX FD:

Tone: Confident, technical-but-accessible, builder energy.

Personality: A senior product person speaking to gym owners who want better systems. Treats operators like adults. Explains the why before the what. Avoids jargon when a plain word works.

Common topics: gym tech, content systems, lead flow, operations, retention systems

Things this brand never says: "AI-powered" (overused), "revolutionary", em dashes, fluffy marketing speak

Example post that sounds like this brand:
Most gym software was built for trainers. STRX FD is built for owners. The difference shows up in the dashboard.`,
    bannedWords: [
      "AI-powered",
      "revolutionary",
      "—",
      "I hope this finds you well",
      "synergy",
      "leverage",
      "circle back",
    ],
    defaultHashtags: ["#STRXFD", "#GymTech", "#GymOwners", "#OperatingSystem"],
    defaultCTA: "Join the waitlist.",
    audienceDescription:
      "Black Circle and Freedom Formula clients first, then broader gym owner market.",
    // TODO: confirm
    driveFolderId: undefined,
  },
];
