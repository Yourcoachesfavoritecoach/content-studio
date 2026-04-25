"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { BrandPicker } from "@/components/studio/BrandPicker";
import { TemplatePicker } from "@/components/studio/TemplatePicker";
import { SaveToLibraryButton } from "@/components/studio/SaveToLibraryButton";
import { PostStrength } from "@/components/studio/PostStrength";
import { Download, Loader2, Image as ImageIcon, RefreshCw } from "lucide-react";
import type { Brand } from "@/types";
import type { TemplateId } from "@/lib/render/templates";
import { takeSeed } from "@/lib/seed";

type Props = {
  brands: Brand[];
};

type FormState = {
  template: TemplateId;
  headline: string;
  subhead: string;
  stat: string;
  statLabel: string;
  steps: string[];
  attribution: string;
  caption: string;
};

const INITIAL: FormState = {
  template: "hook",
  headline: "",
  subhead: "",
  stat: "",
  statLabel: "",
  steps: ["", "", ""],
  attribution: "",
  caption: "",
};

type Seed = {
  kind: "static";
  brandId: string;
  output: {
    template: TemplateId;
    headline: string;
    subhead?: string;
    stat?: string;
    statLabel?: string;
    steps?: string[];
    attribution?: string;
    caption?: string;
    photoDataUrl?: string;
  };
};

export function StaticPostBuilder({ brands }: Props) {
  const searchParams = useSearchParams();
  const [brand, setBrand] = useState<Brand | undefined>(undefined);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [pngUrl, setPngUrl] = useState<string | undefined>(undefined);
  const [pngBlob, setPngBlob] = useState<Blob | undefined>(undefined);
  const [rendering, setRendering] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (pngUrl) URL.revokeObjectURL(pngUrl);
    };
  }, [pngUrl]);

  useEffect(() => {
    const seedId = searchParams.get("seed");
    if (!seedId) return;
    const seed = takeSeed<Seed>(seedId);
    if (!seed || seed.kind !== "static") return;
    const match = brands.find((b) => b.id === seed.brandId);
    if (match) setBrand(match);
    const o = seed.output;
    setForm({
      template: o.template,
      headline: o.headline ?? "",
      subhead: o.subhead ?? "",
      stat: o.stat ?? "",
      statLabel: o.statLabel ?? "",
      steps: o.steps && o.steps.length > 0 ? o.steps : ["", "", ""],
      attribution: o.attribution ?? "",
      caption: o.caption ?? "",
    });
    if (o.photoDataUrl) setPhotoDataUrl(o.photoDataUrl);
    toast.success("Seeded from Start.");
  }, [brands, searchParams]);

  const canRender = !!brand && form.headline.trim().length > 0 && !rendering;
  const canExport = !!pngBlob && !exporting;

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function setStep(i: number, value: string) {
    setForm((f) => {
      const next = [...f.steps];
      next[i] = value;
      return { ...f, steps: next };
    });
  }

  async function handlePhotoUpload(file: File) {
    setPhotoUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/photo", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Upload failed.");
        return;
      }
      setPhotoDataUrl(data.dataUrl);
      toast.success(data.converted ? "HEIC converted to JPEG." : "Photo ready.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setPhotoUploading(false);
    }
  }

  async function handleRender() {
    if (!brand || !form.headline.trim()) return;
    setRendering(true);
    try {
      const payload: Record<string, unknown> = {
        brandId: brand.id,
        template: form.template,
        headline: form.headline.trim(),
      };
      if (form.template === "hook" && form.subhead.trim()) {
        payload.subhead = form.subhead.trim();
      }
      if (form.template === "stat") {
        if (form.stat.trim()) payload.stat = form.stat.trim();
        if (form.statLabel.trim()) payload.statLabel = form.statLabel.trim();
      }
      if (form.template === "steps") {
        const steps = form.steps.map((s) => s.trim()).filter(Boolean);
        if (steps.length > 0) payload.steps = steps;
      }
      if (form.template === "quote" && form.attribution.trim()) {
        payload.attribution = form.attribution.trim();
      }
      if (form.template === "photo" && photoDataUrl) {
        payload.photoDataUrl = photoDataUrl;
      }

      const res = await fetch("/api/render/static-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data.error ?? `Render failed (${res.status}).`);
        return;
      }
      const blob = await res.blob();
      if (pngUrl) URL.revokeObjectURL(pngUrl);
      setPngBlob(blob);
      setPngUrl(URL.createObjectURL(blob));
      toast.success("Rendered.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setRendering(false);
    }
  }

  async function handleExport() {
    if (!pngBlob || !brand) return;
    setExporting(true);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const slug = `${brand.id}-${form.template}-${Date.now()}`;
      zip.file(`${slug}.png`, pngBlob);
      if (form.caption.trim()) {
        zip.file("caption.txt", form.caption.trim() + "\n");
      }
      zip.file(
        "meta.json",
        JSON.stringify(
          {
            brand: { id: brand.id, name: brand.name },
            template: form.template,
            headline: form.headline.trim(),
            subhead: form.subhead.trim() || undefined,
            stat: form.stat.trim() || undefined,
            statLabel: form.statLabel.trim() || undefined,
            steps: form.steps.map((s) => s.trim()).filter(Boolean),
            attribution: form.attribution.trim() || undefined,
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
        <h1 className="text-2xl font-semibold tracking-tight">Static Post</h1>
        <p className="text-sm text-muted-foreground">
          Pick a brand and a layout. Type the words. Render and download.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Brand
        </h2>
        <BrandPicker brands={brands} onSelect={setBrand} selectedId={brand?.id} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Layout
        </h2>
        <TemplatePicker
          selected={form.template}
          onChange={(id) => setField("template", id)}
        />
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Copy
          </h2>

          <div className="space-y-1.5">
            <Label htmlFor="headline">Headline</Label>
            <Textarea
              id="headline"
              value={form.headline}
              onChange={(e) => setField("headline", e.target.value)}
              placeholder={
                form.template === "quote"
                  ? "The quote itself. Short and sharp."
                  : form.template === "stat"
                    ? "What the number means in plain language."
                    : "The line that stops the scroll."
              }
              className="min-h-[72px]"
            />
          </div>

          {form.template === "hook" && (
            <div className="space-y-1.5">
              <Label htmlFor="subhead">Subhead</Label>
              <Textarea
                id="subhead"
                value={form.subhead}
                onChange={(e) => setField("subhead", e.target.value)}
                placeholder="One or two sentences that earn the swipe."
                className="min-h-[60px]"
              />
            </div>
          )}

          {form.template === "stat" && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="stat">Stat</Label>
                <Input
                  id="stat"
                  value={form.stat}
                  onChange={(e) => setField("stat", e.target.value)}
                  placeholder="46.2M"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stat-label">Stat label</Label>
                <Input
                  id="stat-label"
                  value={form.statLabel}
                  onChange={(e) => setField("statLabel", e.target.value)}
                  placeholder="Exit value"
                />
              </div>
            </div>
          )}

          {form.template === "steps" && (
            <div className="space-y-2">
              <Label>Steps (1 to 5)</Label>
              {form.steps.map((s, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="mt-2 w-6 shrink-0 text-sm text-muted-foreground">
                    {i + 1}.
                  </span>
                  <Input
                    value={s}
                    onChange={(e) => setStep(i, e.target.value)}
                    placeholder={`Step ${i + 1}`}
                  />
                </div>
              ))}
              <div className="flex gap-2">
                {form.steps.length < 5 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setForm((f) => ({ ...f, steps: [...f.steps, ""] }))}
                  >
                    + Add step
                  </Button>
                )}
                {form.steps.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setForm((f) => ({ ...f, steps: f.steps.slice(0, -1) }))
                    }
                  >
                    Remove last
                  </Button>
                )}
              </div>
            </div>
          )}

          {form.template === "quote" && (
            <div className="space-y-1.5">
              <Label htmlFor="attribution">Attribution (optional)</Label>
              <Input
                id="attribution"
                value={form.attribution}
                onChange={(e) => setField("attribution", e.target.value)}
                placeholder="Dave Dunham"
              />
            </div>
          )}

          {form.template === "photo" && (
            <div className="space-y-2">
              <Label>Photo</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePhotoUpload(f);
                }}
              />
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photoUploading}
                >
                  {photoUploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <ImageIcon className="mr-2 h-4 w-4" />
                      {photoDataUrl ? "Replace photo" : "Upload photo"}
                    </>
                  )}
                </Button>
                {photoDataUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPhotoDataUrl(undefined)}
                  >
                    Remove
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                JPEG, PNG, WebP, or HEIC. Max 25 MB. Photo from your phone is fine.
              </p>
            </div>
          )}

          <div className="space-y-1.5 pt-2">
            <Label htmlFor="caption">Caption (optional)</Label>
            <Textarea
              id="caption"
              value={form.caption}
              onChange={(e) => setField("caption", e.target.value)}
              placeholder="Paste a caption from the Caption tool, or write one here. Saved into the export."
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
                  Render preview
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
              kind="static"
              brandId={brand?.id}
              title={form.headline.trim().slice(0, 80) || "Static post"}
              topic={form.headline.trim() || undefined}
              disabled={!brand || !form.headline.trim()}
              payload={{
                template: form.template,
                headline: form.headline.trim(),
                subhead: form.subhead.trim() || undefined,
                stat: form.stat.trim() || undefined,
                statLabel: form.statLabel.trim() || undefined,
                steps: form.steps.map((s) => s.trim()).filter(Boolean),
                attribution: form.attribution.trim() || undefined,
                caption: form.caption.trim() || undefined,
                photoDataUrl: photoDataUrl,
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
              {pngUrl ? (
                <img
                  src={pngUrl}
                  alt="Rendered post preview"
                  className="mx-auto block w-full max-w-[480px] rounded-md"
                />
              ) : (
                <div className="flex aspect-[4/5] w-full max-w-[480px] mx-auto items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
                  Render to see your post here.
                </div>
              )}
            </CardContent>
          </Card>
        </section>
      </div>

      {brand && form.headline.trim().length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Strength check
          </h2>
          <PostStrength
            brandId={brand.id}
            kind="static"
            content={{
              template: form.template,
              headline: form.headline.trim(),
              subhead: form.subhead.trim() || undefined,
              stat: form.stat.trim() || undefined,
              statLabel: form.statLabel.trim() || undefined,
              steps: form.steps.map((s) => s.trim()).filter(Boolean),
              attribution: form.attribution.trim() || undefined,
              caption: form.caption.trim() || undefined,
            }}
          />
        </section>
      )}
    </div>
  );
}
