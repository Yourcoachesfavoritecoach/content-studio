"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertTriangle, Loader2, Sparkles, Wrench } from "lucide-react";

export type CritiqueKind = "caption" | "static" | "carousel" | "video";

type Improvement = { target: string; suggestion: string };

export type Critique = {
  score: number;
  verdict: "publish" | "tweak" | "rewrite" | "scrap";
  headline: string;
  strengths: string[];
  weaknesses: string[];
  improvements: Improvement[];
};

type Props = {
  brandId: string | undefined;
  kind: CritiqueKind;
  content: unknown;
  auto?: boolean;
};

const VERDICT_LABEL: Record<Critique["verdict"], string> = {
  publish: "Publish",
  tweak: "Tweak",
  rewrite: "Rewrite",
  scrap: "Scrap",
};

const VERDICT_TONE: Record<Critique["verdict"], string> = {
  publish: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  tweak: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  rewrite: "border-orange-500/40 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  scrap: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",
};

function scoreColor(score: number): string {
  if (score >= 8) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 6) return "text-amber-600 dark:text-amber-400";
  if (score >= 4) return "text-orange-600 dark:text-orange-400";
  return "text-red-600 dark:text-red-400";
}

export function PostStrength({ brandId, kind, content, auto }: Props) {
  const [loading, setLoading] = useState(false);
  const [critique, setCritique] = useState<Critique | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastKeyRef = useRef<string | null>(null);

  async function runCritique() {
    if (!brandId) {
      toast.error("Pick a brand first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/critique", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId, kind, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Critique failed.");
        return;
      }
      setCritique(data.critique as Critique);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!auto || !brandId) return;
    const key = JSON.stringify({ brandId, kind, content });
    if (key === lastKeyRef.current) return;
    lastKeyRef.current = key;
    setCritique(null);
    runCritique();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, brandId, kind, JSON.stringify(content)]);

  if (!critique && !loading && !error) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={runCritique}
        disabled={!brandId}
      >
        <Sparkles className="mr-2 h-3.5 w-3.5" />
        Check strength
      </Button>
    );
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`text-3xl font-semibold ${critique ? scoreColor(critique.score) : "text-muted-foreground"}`}>
              {loading ? <Loader2 className="h-7 w-7 animate-spin" /> : critique ? `${critique.score}/10` : "—"}
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
                  Post strength
                </p>
                {critique && (
                  <Badge className={`border ${VERDICT_TONE[critique.verdict]}`} variant="outline">
                    {VERDICT_LABEL[critique.verdict]}
                  </Badge>
                )}
              </div>
              {critique && <p className="text-sm">{critique.headline}</p>}
              {loading && !critique && (
                <p className="text-sm text-muted-foreground">Reading the post against brand voice...</p>
              )}
            </div>
          </div>
          {critique && (
            <Button type="button" variant="ghost" size="sm" onClick={runCritique} disabled={loading}>
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Re-check"}
            </Button>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <p className="font-medium">Couldn&apos;t check strength.</p>
              <p className="text-xs">{error}</p>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={runCritique}>
              Retry
            </Button>
          </div>
        )}

        {critique && (
          <div className="grid gap-3 lg:grid-cols-3">
            <Section
              icon={<CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
              title="Strengths"
              items={critique.strengths}
              empty="Nothing notably strong."
            />
            <Section
              icon={<AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
              title="Weaknesses"
              items={critique.weaknesses}
              empty="None flagged."
            />
            <div className="space-y-2 rounded-md border bg-muted/40 p-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-foreground" />
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Improvements
                </p>
              </div>
              {critique.improvements.length === 0 ? (
                <p className="text-xs text-muted-foreground">Ship it.</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {critique.improvements.map((imp, i) => (
                    <li key={i} className="space-y-0.5">
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">
                        {imp.target}
                      </p>
                      <p>{imp.suggestion}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Section({
  icon,
  title,
  items,
  empty,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  empty: string;
}) {
  return (
    <div className="space-y-2 rounded-md border bg-muted/40 p-3">
      <div className="flex items-center gap-2">
        {icon}
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </p>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-1.5 text-sm">
          {items.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
