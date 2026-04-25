"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandPicker } from "@/components/studio/BrandPicker";
import { SaveToLibraryButton } from "@/components/studio/SaveToLibraryButton";
import { PostStrength } from "@/components/studio/PostStrength";
import { ArrowRight, Copy, Loader2, Sparkles } from "lucide-react";
import type { Brand } from "@/types";
import { putSeed } from "@/lib/seed";

type Format = "auto" | "caption" | "static" | "carousel" | "video";
type ResolvedFormat = Exclude<Format, "auto">;

type CaptionVariation = { text: string; hashtags: string[]; cta: string };
type CaptionOutput = {
  short_hook: CaptionVariation;
  story_driven: CaptionVariation;
  direct_teach: CaptionVariation;
};

type StaticOutput = {
  template: "hook" | "stat" | "steps" | "quote";
  headline: string;
  subhead?: string;
  stat?: string;
  statLabel?: string;
  steps?: string[];
  attribution?: string;
  caption: string;
  hashtags: string[];
};

type CarouselSlide = {
  type: "cover" | "hook" | "list" | "quote" | "cta";
  headline: string;
  subhead?: string;
  body?: string;
  items?: string[];
  attribution?: string;
  cta?: string;
};

type CarouselOutput = {
  slides: CarouselSlide[];
  caption: string;
  hashtags: string[];
};

type VideoScripted = {
  hook: string;
  beats: { line: string; note: string }[];
  cta: string;
  caption: string;
  hashtags: string[];
};

type VideoOverlay = {
  hook: string;
  overlays: { text: string; timing: string }[];
  cta: string;
  caption: string;
  hashtags: string[];
};

type StartResponse =
  | { format: "caption"; routeReason?: string; brand: { id: string; name: string }; topic: string; brainDump: string; seed: unknown; output: CaptionOutput }
  | { format: "static"; routeReason?: string; brand: { id: string; name: string }; topic: string; brainDump: string; seed: unknown; output: StaticOutput }
  | { format: "carousel"; routeReason?: string; brand: { id: string; name: string }; topic: string; brainDump: string; seed: unknown; output: CarouselOutput }
  | { format: "video"; routeReason?: string; brand: { id: string; name: string }; topic: string; brainDump: string; seed: { mode: "scripted" | "overlay"; length: string; topic: string; context: string }; output: VideoScripted | VideoOverlay };

const FORMAT_OPTIONS: { value: Format; label: string; hint: string }[] = [
  { value: "auto", label: "Auto", hint: "Let the studio pick" },
  { value: "caption", label: "Caption", hint: "Just words" },
  { value: "static", label: "Static", hint: "One image" },
  { value: "carousel", label: "Carousel", hint: "Swipeable" },
  { value: "video", label: "Video", hint: "Script + caption" },
];

const FORMAT_LABEL: Record<ResolvedFormat, string> = {
  caption: "Caption",
  static: "Static post",
  carousel: "Carousel",
  video: "Video kit",
};

const FORMAT_ROUTE: Record<ResolvedFormat, string> = {
  caption: "/caption",
  static: "/static",
  carousel: "/carousel",
  video: "/video",
};

const LIBRARY_KIND: Record<ResolvedFormat, "caption" | "static" | "carousel" | "video"> = {
  caption: "caption",
  static: "static",
  carousel: "carousel",
  video: "video",
};

type Props = {
  brands: Brand[];
};

export function StartStudio({ brands }: Props) {
  const router = useRouter();
  const [brand, setBrand] = useState<Brand | undefined>(undefined);
  const [brainDump, setBrainDump] = useState("");
  const [format, setFormat] = useState<Format>("auto");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<StartResponse | null>(null);

  const canSubmit = !!brand && brainDump.trim().length > 0 && !loading;

  async function handleGenerate() {
    if (!brand || !brainDump.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: brand.id,
          brainDump: brainDump.trim(),
          format,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Generation failed.");
        return;
      }
      setResult(data as StartResponse);
      toast.success(`${FORMAT_LABEL[(data as StartResponse).format]} ready.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }

  function handleRefine() {
    if (!result) return;
    const id = putSeed({
      kind: result.format,
      brandId: result.brand.id,
      seed: result.seed,
      output: result.output,
      topic: result.topic,
      brainDump: result.brainDump,
    });
    if (!id) {
      toast.error("Could not stash seed.");
      return;
    }
    router.push(`${FORMAT_ROUTE[result.format]}?seed=${id}`);
  }

  function copyAll() {
    if (!result) return;
    const text = formatForClipboard(result);
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success("Copied."))
      .catch(() => toast.error("Copy failed."));
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Start</h1>
        <p className="text-sm text-muted-foreground">
          Dump what you&apos;re thinking. Studio picks the format and writes it for you.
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
          What&apos;s on your mind
        </h2>

        <div className="space-y-1.5">
          <Label htmlFor="brain-dump">Brain dump</Label>
          <Textarea
            id="brain-dump"
            value={brainDump}
            onChange={(e) => setBrainDump(e.target.value)}
            placeholder="A thought, a story, a number, a frustration. One paragraph or three. We'll shape it."
            className="min-h-[160px]"
          />
        </div>

        <div className="space-y-1.5">
          <Label>Format</Label>
          <div className="flex flex-wrap gap-2">
            {FORMAT_OPTIONS.map((opt) => {
              const active = format === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFormat(opt.value)}
                  className={`flex flex-col items-start rounded-md border px-3 py-2 text-left transition-colors ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "hover:bg-muted"
                  }`}
                  aria-pressed={active}
                >
                  <span className="text-sm font-medium">{opt.label}</span>
                  <span className={`text-xs ${active ? "opacity-80" : "text-muted-foreground"}`}>
                    {opt.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <Button onClick={handleGenerate} disabled={!canSubmit}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Building...
              </>
            ) : (
              <>
                <Sparkles className="mr-2 h-4 w-4" />
                Generate
              </>
            )}
          </Button>
        </div>
      </section>

      {result && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                Result
              </h2>
              <Badge>{FORMAT_LABEL[result.format]}</Badge>
              {result.routeReason && (
                <span className="text-xs text-muted-foreground">{result.routeReason}</span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={copyAll}>
                <Copy className="mr-2 h-3.5 w-3.5" />
                Copy
              </Button>
              <SaveToLibraryButton
                kind={LIBRARY_KIND[result.format]}
                brandId={result.brand.id}
                title={result.topic.slice(0, 80) || FORMAT_LABEL[result.format]}
                topic={result.topic || undefined}
                payload={buildLibraryPayload(result)}
                size="sm"
              />
              <Button size="sm" onClick={handleRefine}>
                Refine in builder
                <ArrowRight className="ml-2 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
          <Card>
            <CardContent className="space-y-4 p-4 text-sm">
              <ResultBody result={result} />
            </CardContent>
          </Card>
          <PostStrength
            brandId={result.brand.id}
            kind={LIBRARY_KIND[result.format]}
            content={result.output}
            auto
          />
        </section>
      )}
    </div>
  );
}

function ResultBody({ result }: { result: StartResponse }) {
  if (result.format === "caption") {
    return <CaptionBody output={result.output} />;
  }
  if (result.format === "static") {
    return <StaticBody output={result.output} />;
  }
  if (result.format === "carousel") {
    return <CarouselBody output={result.output} />;
  }
  return <VideoBody output={result.output} mode={result.seed.mode} />;
}

function CaptionBody({ output }: { output: CaptionOutput }) {
  const keys: (keyof CaptionOutput)[] = ["short_hook", "story_driven", "direct_teach"];
  const labels: Record<keyof CaptionOutput, string> = {
    short_hook: "Short hook",
    story_driven: "Story-driven",
    direct_teach: "Direct teach",
  };
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {keys.map((k) => {
        const v = output[k];
        return (
          <div key={k} className="space-y-2 rounded-md border p-3">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {labels[k]}
            </p>
            <div className="whitespace-pre-wrap rounded-md bg-muted/40 p-2">{v.text}</div>
            <div className="rounded-md bg-muted/40 p-2">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">CTA</p>
              <p>{v.cta}</p>
            </div>
            {v.hashtags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {v.hashtags.map((h) => (
                  <span key={h} className="rounded border bg-background px-2 py-0.5 text-xs">
                    {h}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function StaticBody({ output }: { output: StaticOutput }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="rounded border bg-muted/40 px-2 py-0.5 uppercase tracking-wide">
          {output.template}
        </span>
      </div>
      <div className="rounded-md border bg-muted/40 p-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Headline</p>
        <p className="mt-1 text-base font-medium">{output.headline}</p>
      </div>
      {output.subhead && (
        <div className="rounded-md border bg-muted/40 p-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Subhead</p>
          <p className="mt-1">{output.subhead}</p>
        </div>
      )}
      {output.template === "stat" && (output.stat || output.statLabel) && (
        <div className="rounded-md border bg-muted/40 p-3">
          <p className="text-3xl font-semibold">{output.stat}</p>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {output.statLabel}
          </p>
        </div>
      )}
      {output.template === "steps" && output.steps && output.steps.length > 0 && (
        <ol className="space-y-1 rounded-md border bg-muted/40 p-3 pl-6 list-decimal">
          {output.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
      {output.template === "quote" && output.attribution && (
        <p className="text-xs italic text-muted-foreground">— {output.attribution}</p>
      )}
      <div className="rounded-md border bg-muted/40 p-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Caption</p>
        <p className="mt-1 whitespace-pre-wrap">{output.caption}</p>
      </div>
      {output.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {output.hashtags.map((h) => (
            <span key={h} className="rounded border bg-background px-2 py-0.5 text-xs">
              {h}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function CarouselBody({ output }: { output: CarouselOutput }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {output.slides.map((s, i) => (
          <div key={i} className="space-y-1.5 rounded-md border bg-muted/40 p-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="rounded border bg-background px-2 py-0.5 uppercase tracking-wide">
                {s.type}
              </span>
              <span>
                {String(i + 1).padStart(2, "0")} / {String(output.slides.length).padStart(2, "0")}
              </span>
            </div>
            <p className="font-medium">{s.headline}</p>
            {s.subhead && <p className="text-xs text-muted-foreground">{s.subhead}</p>}
            {s.body && <p className="text-sm">{s.body}</p>}
            {s.items && s.items.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 text-sm">
                {s.items.map((it, idx) => (
                  <li key={idx}>{it}</li>
                ))}
              </ul>
            )}
            {s.attribution && (
              <p className="text-xs italic text-muted-foreground">— {s.attribution}</p>
            )}
            {s.cta && <p className="text-sm font-medium">{s.cta}</p>}
          </div>
        ))}
      </div>
      <div className="rounded-md border bg-muted/40 p-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Caption</p>
        <p className="mt-1 whitespace-pre-wrap">{output.caption}</p>
      </div>
      {output.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {output.hashtags.map((h) => (
            <span key={h} className="rounded border bg-background px-2 py-0.5 text-xs">
              {h}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function VideoBody({
  output,
  mode,
}: {
  output: VideoScripted | VideoOverlay;
  mode: "scripted" | "overlay";
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-md border bg-muted/40 p-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Hook</p>
        <p className="mt-1 font-medium">{output.hook}</p>
      </div>
      {mode === "scripted" && "beats" in output && (
        <ol className="space-y-2 rounded-md border bg-muted/40 p-3 pl-6 list-decimal">
          {output.beats.map((b, i) => (
            <li key={i} className="space-y-0.5">
              <p>{b.line}</p>
              {b.note && <p className="text-xs text-muted-foreground">{b.note}</p>}
            </li>
          ))}
        </ol>
      )}
      {mode === "overlay" && "overlays" in output && (
        <ul className="space-y-2 rounded-md border bg-muted/40 p-3">
          {output.overlays.map((o, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="shrink-0 rounded border bg-background px-1.5 py-0.5 text-xs text-muted-foreground">
                {o.timing}
              </span>
              <p>{o.text}</p>
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-md border bg-muted/40 p-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">CTA</p>
        <p className="mt-1">{output.cta}</p>
      </div>
      <div className="rounded-md border bg-muted/40 p-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">Caption</p>
        <p className="mt-1 whitespace-pre-wrap">{output.caption}</p>
      </div>
      {output.hashtags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {output.hashtags.map((h) => (
            <span key={h} className="rounded border bg-background px-2 py-0.5 text-xs">
              {h}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function buildLibraryPayload(result: StartResponse): unknown {
  if (result.format === "caption") {
    const seed = result.seed as { postType: string; goal: string; topic: string; context?: string };
    return {
      postType: seed.postType,
      goal: seed.goal,
      topic: seed.topic,
      context: seed.context,
      captions: result.output,
    };
  }
  if (result.format === "static") {
    return result.output;
  }
  if (result.format === "carousel") {
    return { slides: result.output.slides, caption: result.output.caption };
  }
  const seed = result.seed;
  return {
    mode: seed.mode,
    length: seed.length,
    topic: seed.topic,
    context: seed.context,
    output: result.output,
  };
}

function formatForClipboard(result: StartResponse): string {
  if (result.format === "caption") {
    const o = result.output;
    return [
      `SHORT HOOK\n${o.short_hook.text}\n${o.short_hook.cta}\n${o.short_hook.hashtags.join(" ")}`,
      `STORY-DRIVEN\n${o.story_driven.text}\n${o.story_driven.cta}\n${o.story_driven.hashtags.join(" ")}`,
      `DIRECT TEACH\n${o.direct_teach.text}\n${o.direct_teach.cta}\n${o.direct_teach.hashtags.join(" ")}`,
    ].join("\n\n---\n\n");
  }
  if (result.format === "static") {
    const o = result.output;
    const parts = [`[${o.template.toUpperCase()}]`, o.headline];
    if (o.subhead) parts.push(o.subhead);
    if (o.stat) parts.push(`${o.stat} — ${o.statLabel ?? ""}`);
    if (o.steps) parts.push(o.steps.map((s, i) => `${i + 1}. ${s}`).join("\n"));
    if (o.attribution) parts.push(`— ${o.attribution}`);
    parts.push("");
    parts.push(o.caption);
    parts.push(o.hashtags.join(" "));
    return parts.join("\n");
  }
  if (result.format === "carousel") {
    const slides = result.output.slides
      .map((s, i) => {
        const lines = [`SLIDE ${i + 1} [${s.type.toUpperCase()}]`, s.headline];
        if (s.subhead) lines.push(s.subhead);
        if (s.body) lines.push(s.body);
        if (s.items) lines.push(...s.items.map((it) => `- ${it}`));
        if (s.attribution) lines.push(`— ${s.attribution}`);
        if (s.cta) lines.push(s.cta);
        return lines.join("\n");
      })
      .join("\n\n");
    return `${slides}\n\n---\n\n${result.output.caption}\n\n${result.output.hashtags.join(" ")}`;
  }
  const o = result.output;
  const lines = [`HOOK\n${o.hook}`];
  if ("beats" in o) {
    lines.push(o.beats.map((b, i) => `${i + 1}. ${b.line}${b.note ? ` (${b.note})` : ""}`).join("\n"));
  } else {
    lines.push(o.overlays.map((ov) => `[${ov.timing}] ${ov.text}`).join("\n"));
  }
  lines.push(`CTA: ${o.cta}`);
  lines.push(o.caption);
  lines.push(o.hashtags.join(" "));
  return lines.join("\n\n");
}
