"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { BrandPicker } from "@/components/studio/BrandPicker";
import { SaveToLibraryButton } from "@/components/studio/SaveToLibraryButton";
import { PostStrength } from "@/components/studio/PostStrength";
import { Copy, Loader2 } from "lucide-react";
import type { Brand } from "@/types";
import { takeSeed } from "@/lib/seed";

type Variation = {
  text: string;
  hashtags: string[];
  cta: string;
};

type Captions = {
  short_hook: Variation;
  story_driven: Variation;
  direct_teach: Variation;
};

const POST_TYPES = [
  { value: "static", label: "Static post" },
  { value: "carousel", label: "Carousel" },
  { value: "video", label: "Video / Reel" },
  { value: "reel", label: "Reel" },
  { value: "story", label: "Story" },
] as const;

const GOALS = [
  { value: "engagement", label: "Engagement (comments, DMs)" },
  { value: "save", label: "Save (utility, reference)" },
  { value: "click", label: "Click (drive an action)" },
  { value: "share", label: "Share (insider perspective)" },
] as const;

const VARIATION_LABELS: Record<keyof Captions, string> = {
  short_hook: "Short hook",
  story_driven: "Story-driven",
  direct_teach: "Direct teach",
};

const VARIATION_HINTS: Record<keyof Captions, string> = {
  short_hook: "Under 100 chars. Stops the swipe.",
  story_driven: "200-400 words. Narrative arc.",
  direct_teach: "150-350 words. Educational.",
};

type Props = {
  brands: Brand[];
};

type Seed = {
  kind: "caption";
  brandId: string;
  seed: { postType: string; goal: string; topic: string; context?: string };
  output: Captions;
  topic: string;
};

export function CaptionGenerator({ brands }: Props) {
  const searchParams = useSearchParams();
  const [brand, setBrand] = useState<Brand | undefined>(undefined);
  const [postType, setPostType] = useState<(typeof POST_TYPES)[number]["value"]>("static");
  const [goal, setGoal] = useState<(typeof GOALS)[number]["value"]>("engagement");
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [captions, setCaptions] = useState<Captions | null>(null);

  useEffect(() => {
    const seedId = searchParams.get("seed");
    if (!seedId) return;
    const seed = takeSeed<Seed>(seedId);
    if (!seed || seed.kind !== "caption") return;
    const match = brands.find((b) => b.id === seed.brandId);
    if (match) setBrand(match);
    if (seed.seed.postType && POST_TYPES.some((t) => t.value === seed.seed.postType)) {
      setPostType(seed.seed.postType as (typeof POST_TYPES)[number]["value"]);
    }
    if (seed.seed.goal && GOALS.some((g) => g.value === seed.seed.goal)) {
      setGoal(seed.seed.goal as (typeof GOALS)[number]["value"]);
    }
    setTopic(seed.seed.topic ?? seed.topic ?? "");
    if (seed.seed.context) setContext(seed.seed.context);
    if (seed.output) setCaptions(seed.output);
    toast.success("Seeded from Start.");
  }, [brands, searchParams]);

  const canSubmit = !!brand && topic.trim().length > 0 && !loading;

  async function handleGenerate() {
    if (!brand || !topic.trim()) return;
    setLoading(true);
    setCaptions(null);
    try {
      const res = await fetch("/api/generate/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: brand.id,
          postType,
          goal,
          topic: topic.trim(),
          context: context.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Generation failed.");
        return;
      }
      setCaptions(data.captions as Captions);
      toast.success("Three variations ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }

  function copyVariation(key: keyof Captions) {
    if (!captions) return;
    const v = captions[key];
    const out = `${v.text}\n\n${v.cta}\n\n${v.hashtags.join(" ")}`;
    navigator.clipboard
      .writeText(out)
      .then(() => toast.success(`${VARIATION_LABELS[key]} copied.`))
      .catch(() => toast.error("Copy failed."));
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Caption Generator</h1>
        <p className="text-sm text-muted-foreground">
          Three caption variations on any topic, in your brand voice.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Brand
        </h2>
        <BrandPicker brands={brands} onSelect={setBrand} selectedId={brand?.id} />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Post details
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="post-type">Post type</Label>
            <select
              id="post-type"
              value={postType}
              onChange={(e) => setPostType(e.target.value as typeof postType)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {POST_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="goal">Goal</Label>
            <select
              id="goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value as typeof goal)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {GOALS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="topic">Topic</Label>
          <Textarea
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="One sentence on the topic. e.g. 'Why most gym owners stay broke despite hitting their revenue goals.'"
            className="min-h-[80px]"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="context">Context (optional)</Label>
          <Textarea
            id="context"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Anything else the writer should know. Angle, specific numbers, a real situation."
            className="min-h-[60px]"
          />
        </div>

        <div>
          <Button onClick={handleGenerate} disabled={!canSubmit}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Writing your captions...
              </>
            ) : (
              "Generate 3 captions"
            )}
          </Button>
        </div>
      </section>

      {captions && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Variations
            </h2>
            <SaveToLibraryButton
              kind="caption"
              brandId={brand?.id}
              title={topic.trim().slice(0, 80) || "Captions"}
              topic={topic.trim() || undefined}
              payload={{
                postType,
                goal,
                topic: topic.trim(),
                context: context.trim() || undefined,
                captions,
              }}
              size="sm"
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {(Object.keys(captions) as Array<keyof Captions>).map((key) => {
              const v = captions[key];
              return (
                <Card key={key}>
                  <CardContent className="space-y-3 p-4">
                    <div className="space-y-0.5">
                      <p className="text-sm font-medium">{VARIATION_LABELS[key]}</p>
                      <p className="text-xs text-muted-foreground">{VARIATION_HINTS[key]}</p>
                    </div>
                    <div className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3 text-sm">
                      {v.text}
                    </div>
                    <div className="rounded-md border bg-muted/40 p-3 text-sm">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        CTA
                      </p>
                      <p className="mt-1">{v.cta}</p>
                    </div>
                    {v.hashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {v.hashtags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border bg-background px-2 py-0.5 text-xs"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyVariation(key)}
                      className="w-full"
                    >
                      <Copy className="mr-2 h-3.5 w-3.5" />
                      Copy
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <PostStrength brandId={brand?.id} kind="caption" content={captions} />
        </section>
      )}
    </div>
  );
}
