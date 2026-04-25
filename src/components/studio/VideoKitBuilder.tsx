"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BrandPicker } from "@/components/studio/BrandPicker";
import { SaveToLibraryButton } from "@/components/studio/SaveToLibraryButton";
import { PostStrength } from "@/components/studio/PostStrength";
import { Copy, Download, Loader2, Sparkles, Video, Type } from "lucide-react";
import type { Brand } from "@/types";
import { takeSeed } from "@/lib/seed";

type Mode = "overlay" | "scripted";
type Length = "short" | "medium" | "long";

type OverlayItem = { text: string; timing: string };
type Beat = { line: string; note: string };

type OverlayOutput = {
  hook: string;
  overlays: OverlayItem[];
  cta: string;
  caption: string;
  hashtags: string[];
};

type ScriptedOutput = {
  hook: string;
  beats: Beat[];
  cta: string;
  caption: string;
  hashtags: string[];
};

type GenerateResponse =
  | {
      brand: { id: string; name: string };
      mode: "overlay";
      length: Length;
      output: OverlayOutput;
    }
  | {
      brand: { id: string; name: string };
      mode: "scripted";
      length: Length;
      output: ScriptedOutput;
    };

const LENGTH_OPTIONS: ReadonlyArray<{ value: Length; label: string; hint: string }> = [
  { value: "short", label: "15s", hint: "Hook + one point + CTA" },
  { value: "medium", label: "30s", hint: "Hook + 2-3 points + CTA" },
  { value: "long", label: "60s", hint: "Hook + 4-5 points + CTA" },
];

type Props = {
  brands: Brand[];
};

type Seed = {
  kind: "video";
  brandId: string;
  seed: { mode: Mode; length: Length; topic: string; context?: string };
  output: OverlayOutput | ScriptedOutput;
};

export function VideoKitBuilder({ brands }: Props) {
  const searchParams = useSearchParams();
  const [brand, setBrand] = useState<Brand | undefined>(undefined);
  const [mode, setMode] = useState<Mode>("overlay");
  const [length, setLength] = useState<Length>("medium");
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [result, setResult] = useState<GenerateResponse | null>(null);

  useEffect(() => {
    const seedId = searchParams.get("seed");
    if (!seedId) return;
    const seed = takeSeed<Seed>(seedId);
    if (!seed || seed.kind !== "video") return;
    const match = brands.find((b) => b.id === seed.brandId);
    if (match) setBrand(match);
    setMode(seed.seed.mode);
    setLength(seed.seed.length);
    setTopic(seed.seed.topic ?? "");
    if (seed.seed.context) setContext(seed.seed.context);
    if (match) {
      setResult({
        brand: { id: match.id, name: match.name },
        mode: seed.seed.mode,
        length: seed.seed.length,
        output: seed.output,
      } as GenerateResponse);
    }
    toast.success("Seeded from Start.");
  }, [brands, searchParams]);

  const canSubmit = !!brand && topic.trim().length > 0 && !loading;
  const canExport = !!result && !exporting;

  async function handleGenerate() {
    if (!brand || !topic.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/generate/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brandId: brand.id,
          mode,
          length,
          topic: topic.trim(),
          context: context.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? `Generate failed (${res.status}).`);
        return;
      }
      setResult(data as GenerateResponse);
      toast.success(`Video kit ready (${data.mode}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }

  async function copyToClipboard(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied.`);
    } catch {
      toast.error("Copy failed.");
    }
  }

  function buildScriptText(): string {
    if (!result) return "";
    const lines: string[] = [];
    lines.push(`# ${brand?.name ?? ""}`);
    lines.push(result.mode === "overlay" ? "Overlay video" : "Scripted video");
    lines.push(`Topic: ${topic.trim()}`);
    lines.push(`Length: ${result.length}`);
    lines.push("");
    lines.push("## HOOK (first 3 seconds)");
    lines.push(result.output.hook);
    lines.push("");
    if (result.mode === "overlay") {
      lines.push("## OVERLAYS");
      for (const ov of result.output.overlays) {
        lines.push(`[${ov.timing}]  ${ov.text}`);
      }
    } else {
      lines.push("## SCRIPT");
      for (const b of result.output.beats) {
        lines.push(b.line);
        if (b.note?.trim()) lines.push(`   (${b.note.trim()})`);
        lines.push("");
      }
    }
    lines.push("");
    lines.push("## CTA");
    lines.push(result.output.cta);
    return lines.join("\n") + "\n";
  }

  async function handleExport() {
    if (!result || !brand) return;
    setExporting(true);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const ts = Date.now();
      const slug = `${brand.id}-${result.mode}-${ts}`;

      const fileName = result.mode === "overlay" ? "overlays.txt" : "script.txt";
      zip.file(fileName, buildScriptText());

      const captionBlock =
        result.output.caption.trim() +
        (result.output.hashtags.length > 0
          ? "\n\n" + result.output.hashtags.join(" ")
          : "") +
        "\n";
      zip.file("caption.txt", captionBlock);

      zip.file(
        "meta.json",
        JSON.stringify(
          {
            brand: { id: brand.id, name: brand.name },
            mode: result.mode,
            length: result.length,
            topic: topic.trim(),
            context: context.trim() || undefined,
            output: result.output,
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
        <h1 className="text-2xl font-semibold tracking-tight">Video Kit</h1>
        <p className="text-sm text-muted-foreground">
          Pick a style. Type the topic. Get the script or overlays plus a caption. Drop into CapCut.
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
          Style
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              {
                id: "overlay",
                name: "Overlay video",
                hint: "B-roll or action footage with on-screen text overlays. No talking required.",
                icon: Type,
              },
              {
                id: "scripted",
                name: "Scripted video",
                hint: "Talking head. You read the script on camera.",
                icon: Video,
              },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon;
            const isActive = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className="text-left"
                aria-pressed={isActive}
              >
                <Card
                  className={`transition-all hover:shadow-md ${
                    isActive ? "ring-2 ring-foreground" : ""
                  }`}
                >
                  <CardContent className="space-y-2 p-4">
                    <Icon className="h-5 w-5" aria-hidden />
                    <p className="text-sm font-medium">{opt.name}</p>
                    <p className="text-xs text-muted-foreground">{opt.hint}</p>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Length
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {LENGTH_OPTIONS.map((opt) => {
            const isActive = length === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLength(opt.value)}
                className="text-left"
                aria-pressed={isActive}
              >
                <Card
                  className={`transition-all hover:shadow-md ${
                    isActive ? "ring-2 ring-foreground" : ""
                  }`}
                >
                  <CardContent className="space-y-1 p-4">
                    <p className="text-base font-semibold">{opt.label}</p>
                    <p className="text-xs text-muted-foreground">{opt.hint}</p>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-4">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Topic
          </h2>

          <div className="space-y-1.5">
            <Label htmlFor="topic">Topic</Label>
            <Textarea
              id="topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="One sentence on what the video is about. e.g. 'Why most gym owners stay broke chasing revenue.'"
              className="min-h-[80px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="context">Context (optional)</Label>
            <Textarea
              id="context"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="Anything else worth knowing. Angle, real numbers, a specific situation."
              className="min-h-[80px]"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button onClick={handleGenerate} disabled={!canSubmit}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate kit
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
              kind="video"
              brandId={brand?.id}
              title={topic.trim().slice(0, 80) || "Video kit"}
              topic={topic.trim() || undefined}
              disabled={!brand || !result}
              payload={
                result
                  ? {
                      mode: result.mode,
                      length: result.length,
                      topic: topic.trim(),
                      context: context.trim() || undefined,
                      output: result.output,
                    }
                  : null
              }
            />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Result
          </h2>
          {!result ? (
            <Card>
              <CardContent className="p-6">
                <p className="text-sm text-muted-foreground">
                  Generate a kit to see the script, overlays, and caption here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              <Card>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Hook (first 3 seconds)
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(result.output.hook, "Hook")}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p className="text-sm">{result.output.hook}</p>
                </CardContent>
              </Card>

              {result.mode === "overlay" ? (
                <Card>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Overlays
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          copyToClipboard(
                            result.output.overlays
                              .map((o) => `[${o.timing}]  ${o.text}`)
                              .join("\n"),
                            "Overlays",
                          )
                        }
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <ul className="space-y-2">
                      {result.output.overlays.map((ov, i) => (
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
              ) : (
                <Card>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Script beats
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          copyToClipboard(
                            result.output.beats
                              .map((b) =>
                                b.note?.trim()
                                  ? `${b.line}\n   (${b.note.trim()})`
                                  : b.line,
                              )
                              .join("\n\n"),
                            "Script",
                          )
                        }
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <ol className="space-y-3">
                      {result.output.beats.map((b, i) => (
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
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      CTA
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(result.output.cta, "CTA")}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p className="text-sm">{result.output.cta}</p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-2 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Caption
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        copyToClipboard(
                          result.output.caption +
                            (result.output.hashtags.length > 0
                              ? "\n\n" + result.output.hashtags.join(" ")
                              : ""),
                          "Caption",
                        )
                      }
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <p className="whitespace-pre-wrap text-sm">{result.output.caption}</p>
                  {result.output.hashtags.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {result.output.hashtags.join(" ")}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </section>
      </div>

      {brand && result && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Strength check
          </h2>
          <PostStrength brandId={brand.id} kind="video" content={result.output} />
        </section>
      )}
    </div>
  );
}
