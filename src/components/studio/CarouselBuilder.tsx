"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BrandPicker } from "@/components/studio/BrandPicker";
import { SlideEditor } from "@/components/studio/SlideEditor";
import { SaveToLibraryButton } from "@/components/studio/SaveToLibraryButton";
import { PostStrength } from "@/components/studio/PostStrength";
import { Download, Loader2, Plus, RefreshCw } from "lucide-react";
import type { Brand } from "@/types";
import { SLIDE_TYPES, type SlideInput, type SlideType } from "@/lib/render/carousel-types";
import { takeSeed } from "@/lib/seed";

type Props = {
  brands: Brand[];
};

type RenderedSlide = {
  dataUrl: string;
  bytes: number;
};

const SLIDE_LABEL: Record<SlideType, string> = {
  cover: "Cover",
  hook: "Hook",
  list: "List",
  quote: "Quote",
  cta: "CTA",
};

const STARTER_SLIDES: SlideInput[] = [
  { type: "hook", headline: "", body: "" },
  { type: "list", headline: "", items: ["", "", ""] },
  { type: "quote", headline: "", attribution: "" },
];

function emptySlide(type: SlideType): SlideInput {
  switch (type) {
    case "cover":
      return { type, headline: "", subhead: "" };
    case "hook":
      return { type, headline: "", body: "" };
    case "list":
      return { type, headline: "", items: ["", "", ""] };
    case "quote":
      return { type, headline: "", attribution: "" };
    case "cta":
      return { type, headline: "", body: "", cta: "" };
  }
}

type Seed = {
  kind: "carousel";
  brandId: string;
  output: { slides: SlideInput[]; caption: string };
};

export function CarouselBuilder({ brands }: Props) {
  const searchParams = useSearchParams();
  const [brand, setBrand] = useState<Brand | undefined>(undefined);
  const [slides, setSlides] = useState<SlideInput[]>(STARTER_SLIDES);
  const [caption, setCaption] = useState("");
  const [rendered, setRendered] = useState<RenderedSlide[] | undefined>(undefined);
  const [bookendApplied, setBookendApplied] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    setRendered(undefined);
  }, [brand?.id]);

  useEffect(() => {
    const seedId = searchParams.get("seed");
    if (!seedId) return;
    const seed = takeSeed<Seed>(seedId);
    if (!seed || seed.kind !== "carousel") return;
    const match = brands.find((b) => b.id === seed.brandId);
    if (match) setBrand(match);
    if (seed.output?.slides && seed.output.slides.length > 0) {
      setSlides(seed.output.slides);
    }
    if (seed.output?.caption) setCaption(seed.output.caption);
    toast.success("Seeded from Start.");
  }, [brands, searchParams]);

  const validSlides = slides.filter((s) => s.headline.trim().length > 0);
  const canRender = !!brand && validSlides.length >= 1 && !rendering;
  const canExport = !!rendered && rendered.length > 0 && !exporting;

  function updateSlide(i: number, next: SlideInput) {
    setSlides((prev) => prev.map((s, idx) => (idx === i ? next : s)));
  }

  function moveSlide(i: number, dir: -1 | 1) {
    setSlides((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function removeSlide(i: number) {
    setSlides((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== i)));
  }

  function addSlide(type: SlideType) {
    setSlides((prev) => {
      if (prev.length >= 10) {
        toast.error("Carousels max out at 10 slides.");
        return prev;
      }
      return [...prev, emptySlide(type)];
    });
  }

  async function handleRender() {
    if (!brand) return;
    const payloadSlides = slides
      .filter((s) => s.headline.trim().length > 0)
      .map((s) => ({
        type: s.type,
        headline: s.headline.trim(),
        subhead: s.subhead?.trim() || undefined,
        body: s.body?.trim() || undefined,
        items: s.items?.map((it) => it.trim()).filter(Boolean) ?? undefined,
        attribution: s.attribution?.trim() || undefined,
        cta: s.cta?.trim() || undefined,
      }));

    if (payloadSlides.length === 0) {
      toast.error("Add at least one headline.");
      return;
    }

    setRendering(true);
    try {
      const res = await fetch("/api/render/carousel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId: brand.id, slides: payloadSlides }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? `Render failed (${res.status}).`);
        return;
      }
      setRendered(data.slides as RenderedSlide[]);
      setBookendApplied(Boolean(data.bookendApplied));
      toast.success(
        data.bookendApplied
          ? `Rendered ${data.totalSlides} slides (bookends added).`
          : `Rendered ${data.totalSlides} slides.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRendering(false);
    }
  }

  async function handleExport() {
    if (!rendered || !brand) return;
    setExporting(true);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const ts = Date.now();
      const slug = `${brand.id}-carousel-${ts}`;

      for (let i = 0; i < rendered.length; i++) {
        const dataUrl = rendered[i].dataUrl;
        const base64 = dataUrl.split(",")[1];
        const buf = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        const num = (i + 1).toString().padStart(2, "0");
        zip.file(`${num}.png`, buf);
      }

      if (caption.trim()) {
        zip.file("caption.txt", caption.trim() + "\n");
      }

      zip.file(
        "meta.json",
        JSON.stringify(
          {
            brand: { id: brand.id, name: brand.name },
            totalSlides: rendered.length,
            bookendApplied,
            slides: slides
              .filter((s) => s.headline.trim().length > 0)
              .map((s) => ({
                type: s.type,
                headline: s.headline.trim(),
                subhead: s.subhead?.trim() || undefined,
                body: s.body?.trim() || undefined,
                items: s.items?.map((it) => it.trim()).filter(Boolean),
                attribution: s.attribution?.trim() || undefined,
                cta: s.cta?.trim() || undefined,
              })),
            createdAt: new Date().toISOString(),
          },
          null,
          2,
        ),
      );

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast.success("ZIP downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Carousel</h1>
        <p className="text-sm text-muted-foreground">
          3 to 10 slides. Brand-aligned. Render the set, package the ZIP.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Brand
        </h2>
        <BrandPicker brands={brands} onSelect={setBrand} selectedId={brand?.id} />
        {brand?.id === "the-coaching-dept" && (
          <p className="text-xs text-muted-foreground">
            Coaching Dept. carousels auto-add an orange cover and orange CTA bookend.
          </p>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
              Slides ({slides.length})
            </h2>
            <DropdownMenu>
              <DropdownMenuTrigger
                disabled={slides.length >= 10}
                render={
                  <Button variant="outline" size="sm">
                    <Plus className="mr-1 h-4 w-4" />
                    Add slide
                  </Button>
                }
              />
              <DropdownMenuContent align="end">
                {SLIDE_TYPES.map((t) => (
                  <DropdownMenuItem key={t} onClick={() => addSlide(t)}>
                    {SLIDE_LABEL[t]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="space-y-3">
            {slides.map((slide, i) => (
              <SlideEditor
                key={i}
                index={i}
                total={slides.length}
                slide={slide}
                onChange={(next) => updateSlide(i, next)}
                onMoveUp={() => moveSlide(i, -1)}
                onMoveDown={() => moveSlide(i, 1)}
                onRemove={() => removeSlide(i)}
              />
            ))}
          </div>

          <div className="space-y-1.5 pt-2">
            <Label htmlFor="caption">Caption (optional)</Label>
            <Textarea
              id="caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Paste a caption from the Caption tool. Saved into the export."
              className="min-h-[120px]"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button onClick={handleRender} disabled={!canRender}>
              {rendering ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Rendering...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Render carousel
                </>
              )}
            </Button>
            <Button onClick={handleExport} disabled={!canExport} variant="outline">
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Packaging...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Export ZIP
                </>
              )}
            </Button>
            <SaveToLibraryButton
              kind="carousel"
              brandId={brand?.id}
              title={validSlides[0]?.headline.trim().slice(0, 80) || "Carousel"}
              topic={validSlides[0]?.headline.trim() || undefined}
              disabled={!brand || validSlides.length === 0}
              payload={{
                slides: slides
                  .filter((s) => s.headline.trim().length > 0)
                  .map((s) => ({
                    type: s.type,
                    headline: s.headline.trim(),
                    subhead: s.subhead?.trim() || undefined,
                    body: s.body?.trim() || undefined,
                    items: s.items?.map((it) => it.trim()).filter(Boolean),
                    attribution: s.attribution?.trim() || undefined,
                    cta: s.cta?.trim() || undefined,
                  })),
                caption: caption.trim() || undefined,
              }}
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Preview
          </h2>
          <Card>
            <CardContent className="p-4">
              {rendered && rendered.length > 0 ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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
                <div className="flex aspect-[4/5] w-full max-w-[480px] mx-auto items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                  Render to see your carousel here.
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      {brand && validSlides.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Strength check
          </h2>
          <PostStrength
            brandId={brand.id}
            kind="carousel"
            content={{
              slides: slides
                .filter((s) => s.headline.trim().length > 0)
                .map((s) => ({
                  type: s.type,
                  headline: s.headline.trim(),
                  subhead: s.subhead?.trim() || undefined,
                  body: s.body?.trim() || undefined,
                  items: s.items?.map((it) => it.trim()).filter(Boolean),
                  attribution: s.attribution?.trim() || undefined,
                  cta: s.cta?.trim() || undefined,
                })),
              caption: caption.trim() || undefined,
            }}
          />
        </section>
      )}
    </div>
  );
}
