"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Copy, Loader2, RefreshCw, Trash2 } from "lucide-react";
import type { LibraryItem, LibraryItemKind } from "@/types/library";

type Props = {
  item: LibraryItem;
};

const KIND_LABEL: Record<LibraryItemKind, string> = {
  caption: "Caption",
  static: "Static post",
  carousel: "Carousel",
  video: "Video",
};

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} copied.`);
  } catch {
    toast.error("Copy failed.");
  }
}

export function LibraryDetail({ item }: Props) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!confirm("Delete this item from the library?")) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/library/${item.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? "Delete failed.");
        return;
      }
      toast.success("Deleted.");
      router.push("/library");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/library"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to library
        </Link>
        <Button variant="ghost" size="sm" onClick={handleDelete} disabled={deleting}>
          {deleting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="mr-2 h-4 w-4" />
          )}
          Delete
        </Button>
      </div>

      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="text-[10px] uppercase">
            {KIND_LABEL[item.kind]}
          </Badge>
          <span className="text-xs text-muted-foreground">{item.brandName}</span>
          <span className="text-xs text-muted-foreground">·</span>
          <span className="text-xs text-muted-foreground">
            {formatDateTime(item.createdAt)}
          </span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight">{item.title}</h1>
      </header>

      {item.kind === "caption" && <CaptionDetail payload={item.payload} />}
      {item.kind === "static" && (
        <StaticDetail payload={item.payload} brandId={item.brandId} />
      )}
      {item.kind === "carousel" && (
        <CarouselDetail payload={item.payload} brandId={item.brandId} />
      )}
      {item.kind === "video" && <VideoDetail payload={item.payload} />}
    </div>
  );
}

type Variation = { text: string; hashtags: string[]; cta: string };

function CaptionDetail({ payload }: { payload: unknown }) {
  const p = payload as {
    captions: { short_hook: Variation; story_driven: Variation; direct_teach: Variation };
    postType?: string;
    goal?: string;
    topic?: string;
    context?: string;
  };
  const labels: Record<keyof typeof p.captions, string> = {
    short_hook: "Short hook",
    story_driven: "Story-driven",
    direct_teach: "Direct teach",
  };

  return (
    <div className="space-y-4">
      {(p.postType || p.goal) && (
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          {p.postType && <span>Post type: {p.postType}</span>}
          {p.goal && <span>· Goal: {p.goal}</span>}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        {(Object.keys(p.captions) as Array<keyof typeof p.captions>).map((key) => {
          const v = p.captions[key];
          const out = `${v.text}\n\n${v.cta}\n\n${v.hashtags.join(" ")}`;
          return (
            <Card key={key}>
              <CardContent className="space-y-3 p-4">
                <p className="text-sm font-medium">{labels[key]}</p>
                <div className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3 text-sm">
                  {v.text}
                </div>
                <div className="rounded-md border bg-muted/40 p-3 text-sm">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">CTA</p>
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
                  className="w-full"
                  onClick={() => copyText(out, labels[key])}
                >
                  <Copy className="mr-2 h-3.5 w-3.5" />
                  Copy
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function StaticDetail({ payload, brandId }: { payload: unknown; brandId: string }) {
  const p = payload as {
    template: string;
    headline: string;
    subhead?: string;
    stat?: string;
    statLabel?: string;
    steps?: string[];
    attribution?: string;
    caption?: string;
    photoDataUrl?: string;
  };
  const [pngUrl, setPngUrl] = useState<string | undefined>(undefined);
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    return () => {
      if (pngUrl) URL.revokeObjectURL(pngUrl);
    };
  }, [pngUrl]);

  async function handleRender() {
    setRendering(true);
    try {
      const body: Record<string, unknown> = {
        brandId,
        template: p.template,
        headline: p.headline,
      };
      if (p.subhead) body.subhead = p.subhead;
      if (p.stat) body.stat = p.stat;
      if (p.statLabel) body.statLabel = p.statLabel;
      if (p.steps && p.steps.length > 0) body.steps = p.steps;
      if (p.attribution) body.attribution = p.attribution;
      if (p.photoDataUrl) body.photoDataUrl = p.photoDataUrl;

      const res = await fetch("/api/render/static-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? `Render failed (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      if (pngUrl) URL.revokeObjectURL(pngUrl);
      setPngUrl(URL.createObjectURL(blob));
      toast.success("Rendered.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardContent className="space-y-3 p-4 text-sm">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Inputs</p>
          <p>
            <span className="text-muted-foreground">Template:</span> {p.template}
          </p>
          <p>
            <span className="text-muted-foreground">Headline:</span> {p.headline}
          </p>
          {p.subhead && (
            <p>
              <span className="text-muted-foreground">Subhead:</span> {p.subhead}
            </p>
          )}
          {p.stat && (
            <p>
              <span className="text-muted-foreground">Stat:</span> {p.stat}
              {p.statLabel ? ` (${p.statLabel})` : ""}
            </p>
          )}
          {p.steps && p.steps.length > 0 && (
            <div>
              <p className="text-muted-foreground">Steps:</p>
              <ol className="mt-1 list-decimal pl-5">
                {p.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
          )}
          {p.attribution && (
            <p>
              <span className="text-muted-foreground">Attribution:</span> {p.attribution}
            </p>
          )}
          {p.caption && (
            <div>
              <p className="text-muted-foreground">Caption:</p>
              <p className="whitespace-pre-wrap rounded-md border bg-muted/40 p-3">
                {p.caption}
              </p>
            </div>
          )}
          <Button onClick={handleRender} disabled={rendering} className="w-full">
            {rendering ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Rendering...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Re-render preview
              </>
            )}
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-4">
          {pngUrl ? (
            <img
              src={pngUrl}
              alt="Static post preview"
              className="mx-auto block w-full max-w-[480px] rounded-md"
            />
          ) : (
            <div className="flex aspect-[4/5] w-full max-w-[480px] mx-auto items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
              Re-render to view.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

type SavedSlide = {
  type: string;
  headline: string;
  subhead?: string;
  body?: string;
  items?: string[];
  attribution?: string;
  cta?: string;
};

function CarouselDetail({ payload, brandId }: { payload: unknown; brandId: string }) {
  const p = payload as { slides: SavedSlide[]; caption?: string };
  const [rendered, setRendered] = useState<{ dataUrl: string }[] | undefined>(undefined);
  const [bookendApplied, setBookendApplied] = useState(false);
  const [rendering, setRendering] = useState(false);

  async function handleRender() {
    setRendering(true);
    try {
      const res = await fetch("/api/render/carousel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, slides: p.slides }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? `Render failed (${res.status}).`);
        return;
      }
      setRendered(data.slides);
      setBookendApplied(Boolean(data.bookendApplied));
      toast.success(`Rendered ${data.totalSlides} slides.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-sm text-muted-foreground">{p.slides.length} slides</p>
        <Button onClick={handleRender} disabled={rendering} size="sm">
          {rendering ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Rendering...
            </>
          ) : (
            <>
              <RefreshCw className="mr-2 h-4 w-4" />
              Re-render carousel
            </>
          )}
        </Button>
      </div>

      {rendered && rendered.length > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {rendered.map((s, i) => (
              <figure key={i} className="space-y-1">
                <img
                  src={s.dataUrl}
                  alt={`Slide ${i + 1}`}
                  className="block w-full rounded-md border"
                />
                <figcaption className="text-center text-[11px] font-medium text-muted-foreground">
                  {(i + 1).toString().padStart(2, "0")} /{" "}
                  {rendered.length.toString().padStart(2, "0")}
                </figcaption>
              </figure>
            ))}
          </div>
          {bookendApplied && (
            <p className="text-xs text-muted-foreground">
              Bookends applied: cover + CTA wrapped around your slides.
            </p>
          )}
        </div>
      ) : (
        <Card>
          <CardContent className="space-y-3 p-4 text-sm">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Slides</p>
            <ol className="list-decimal space-y-2 pl-5">
              {p.slides.map((s, i) => (
                <li key={i}>
                  <p className="font-medium">
                    [{s.type}] {s.headline}
                  </p>
                  {s.subhead && <p className="text-muted-foreground">{s.subhead}</p>}
                  {s.body && <p className="text-muted-foreground">{s.body}</p>}
                  {s.items && s.items.length > 0 && (
                    <ul className="list-disc pl-5 text-muted-foreground">
                      {s.items.map((it, j) => (
                        <li key={j}>{it}</li>
                      ))}
                    </ul>
                  )}
                  {s.attribution && (
                    <p className="text-muted-foreground">— {s.attribution}</p>
                  )}
                  {s.cta && <p className="text-muted-foreground">CTA: {s.cta}</p>}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {p.caption && (
        <Card>
          <CardContent className="space-y-2 p-4">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Caption</p>
            <p className="whitespace-pre-wrap text-sm">{p.caption}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

type VideoPayload = {
  mode: "overlay" | "scripted";
  length: string;
  topic?: string;
  context?: string;
  output: {
    hook: string;
    cta: string;
    caption: string;
    hashtags: string[];
    overlays?: { text: string; timing: string }[];
    beats?: { line: string; note?: string }[];
  };
};

function VideoDetail({ payload }: { payload: unknown }) {
  const p = payload as VideoPayload;
  const o = p.output;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <Badge variant="outline">{p.mode}</Badge>
        <Badge variant="outline">{p.length}</Badge>
      </div>

      <Card>
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Hook
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => copyText(o.hook, "Hook")}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
          <p className="text-sm">{o.hook}</p>
        </CardContent>
      </Card>

      {p.mode === "overlay" && o.overlays && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Overlays
            </p>
            <ul className="space-y-2">
              {o.overlays.map((ov, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="w-20 shrink-0 font-mono text-xs text-muted-foreground">
                    {ov.timing}
                  </span>
                  <span>{ov.text}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {p.mode === "scripted" && o.beats && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Script beats
            </p>
            <ol className="space-y-3">
              {o.beats.map((b, i) => (
                <li key={i} className="space-y-1 text-sm">
                  <p>
                    <span className="mr-2 font-mono text-xs text-muted-foreground">
                      {i + 1}.
                    </span>
                    {b.line}
                  </p>
                  {b.note?.trim() && (
                    <p className="ml-6 text-xs italic text-muted-foreground">
                      {b.note.trim()}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-2 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            CTA
          </p>
          <p className="text-sm">{o.cta}</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Caption
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                copyText(
                  o.caption +
                    (o.hashtags.length > 0 ? "\n\n" + o.hashtags.join(" ") : ""),
                  "Caption",
                )
              }
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
          <p className="whitespace-pre-wrap text-sm">{o.caption}</p>
          {o.hashtags.length > 0 && (
            <p className="text-xs text-muted-foreground">{o.hashtags.join(" ")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
