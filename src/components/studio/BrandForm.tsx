"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import type { Brand, BrandColors, BrandFonts } from "@/types";

type Mode = "create" | "edit";

type Props = {
  mode: Mode;
  brand?: Brand;
};

const DEFAULT_COLORS: BrandColors = {
  primary: "#F56600",
  secondary: "#522D80",
  accent: "#009CA6",
  background: "#1A1A1A",
  text: "#FFFFFF",
};

const DEFAULT_FONTS: BrandFonts = { heading: "Barlow Condensed", body: "Inter" };

function csvFromArray(arr: string[]): string {
  return arr.join(", ");
}

function arrayFromCsv(csv: string): string[] {
  return csv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function BrandForm({ mode, brand }: Props) {
  const router = useRouter();
  const [name, setName] = useState(brand?.name ?? "");
  const [tagline, setTagline] = useState(brand?.tagline ?? "");
  const [colors, setColors] = useState<BrandColors>(brand?.colors ?? DEFAULT_COLORS);
  const [fonts, setFonts] = useState<BrandFonts>(brand?.fonts ?? DEFAULT_FONTS);
  const [voice, setVoice] = useState(brand?.voice ?? "");
  const [bannedCsv, setBannedCsv] = useState(csvFromArray(brand?.bannedWords ?? []));
  const [hashtagsCsv, setHashtagsCsv] = useState(csvFromArray(brand?.defaultHashtags ?? []));
  const [defaultCTA, setDefaultCTA] = useState(brand?.defaultCTA ?? "");
  const [audienceDescription, setAudienceDescription] = useState(brand?.audienceDescription ?? "");
  const [logoLight, setLogoLight] = useState(brand?.logoLight ?? "");
  const [logoDark, setLogoDark] = useState(brand?.logoDark ?? "");
  const [driveFolderId, setDriveFolderId] = useState(brand?.driveFolderId ?? "");
  const [saving, setSaving] = useState(false);

  function setColor<K extends keyof BrandColors>(key: K, value: string) {
    setColors((prev) => ({ ...prev, [key]: value }));
  }

  function setFont<K extends keyof BrandFonts>(key: K, value: string) {
    setFonts((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !voice.trim()) {
      toast.error("Brand name and voice are required.");
      return;
    }
    setSaving(true);
    const payload = {
      name: name.trim(),
      tagline: tagline.trim(),
      colors,
      fonts,
      logoLight: logoLight.trim() || undefined,
      logoDark: logoDark.trim() || undefined,
      voice: voice.trim(),
      bannedWords: arrayFromCsv(bannedCsv),
      defaultHashtags: arrayFromCsv(hashtagsCsv),
      defaultCTA: defaultCTA.trim(),
      audienceDescription: audienceDescription.trim(),
      driveFolderId: driveFolderId.trim() || undefined,
    };

    try {
      const url = mode === "create" ? "/api/brands" : `/api/brands/${brand!.id}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.formErrors?.[0] ?? `Save failed (${res.status})`);
      }
      toast.success(mode === "create" ? "Brand created." : "Brand saved.");
      router.push("/brands");
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(archived: boolean) {
    if (!brand) return;
    const res = await fetch(`/api/brands/${brand.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ archived }),
    });
    if (!res.ok) {
      toast.error("Could not change archive state.");
      return;
    }
    toast.success(archived ? "Brand archived." : "Brand restored.");
    router.push("/brands");
    router.refresh();
  }

  async function handleDelete() {
    if (!brand) return;
    if (!confirm(`Delete "${brand.name}" permanently? This cannot be undone.`)) return;
    const res = await fetch(`/api/brands/${brand.id}`, { method: "DELETE" });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error ?? "Delete failed.");
      return;
    }
    toast.success("Brand deleted.");
    router.push("/brands");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardContent className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Brand name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tagline">Tagline</Label>
              <Input
                id="tagline"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Profit Favors the Decisive."
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="audience">Audience</Label>
            <Textarea
              id="audience"
              value={audienceDescription}
              onChange={(e) => setAudienceDescription(e.target.value)}
              placeholder="Gym owners doing $40K-$200K/mo who are tired of being the bottleneck."
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="text-base font-semibold">Colors</h2>
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {(Object.keys(colors) as Array<keyof BrandColors>).map((key) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`color-${key}`} className="capitalize">
                  {key}
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    id={`color-${key}`}
                    value={colors[key]}
                    onChange={(e) => setColor(key, e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border"
                  />
                  <Input
                    value={colors[key]}
                    onChange={(e) => setColor(key, e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="text-base font-semibold">Fonts</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="font-heading">Heading</Label>
              <Input
                id="font-heading"
                value={fonts.heading}
                onChange={(e) => setFont("heading", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="font-body">Body</Label>
              <Input
                id="font-body"
                value={fonts.body}
                onChange={(e) => setFont("body", e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="text-base font-semibold">Voice</h2>
          <p className="text-xs text-muted-foreground">
            Tone, personality, common topics, things this brand never says, an example post.
          </p>
          <Textarea
            value={voice}
            onChange={(e) => setVoice(e.target.value)}
            rows={10}
            required
            placeholder={`Tone: ...\nPersonality: ...\nCommon topics: ...\nThings this brand never says: ...\nExample post: ...`}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="text-base font-semibold">Defaults</h2>
          <div className="space-y-2">
            <Label htmlFor="cta">Default CTA</Label>
            <Input
              id="cta"
              value={defaultCTA}
              onChange={(e) => setDefaultCTA(e.target.value)}
              placeholder="DM me PROFIT for the playbook."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hashtags">Default hashtags (comma-separated)</Label>
            <Input
              id="hashtags"
              value={hashtagsCsv}
              onChange={(e) => setHashtagsCsv(e.target.value)}
              placeholder="#gymowner, #fitnessbusiness"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="banned">Banned words (comma-separated)</Label>
            <Input
              id="banned"
              value={bannedCsv}
              onChange={(e) => setBannedCsv(e.target.value)}
              placeholder="synergy, leverage, circle back"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="text-base font-semibold">Optional</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="logo-light">Logo (light) URL</Label>
              <Input
                id="logo-light"
                value={logoLight}
                onChange={(e) => setLogoLight(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logo-dark">Logo (dark) URL</Label>
              <Input
                id="logo-dark"
                value={logoDark}
                onChange={(e) => setLogoDark(e.target.value)}
                placeholder="https://..."
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="drive">Google Drive folder ID</Label>
            <Input
              id="drive"
              value={driveFolderId}
              onChange={(e) => setDriveFolderId(e.target.value)}
              placeholder="0AABB-..."
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {mode === "create" ? "Create brand" : "Save changes"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/brands")}>
          Cancel
        </Button>

        {mode === "edit" && brand ? (
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {brand.status === "active" ? (
              <Button type="button" variant="outline" onClick={() => handleArchive(true)}>
                Archive
              </Button>
            ) : (
              <Button type="button" variant="outline" onClick={() => handleArchive(false)}>
                Restore
              </Button>
            )}
            {brand.status === "archived" ? (
              <Button type="button" variant="destructive" onClick={handleDelete}>
                Delete
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </form>
  );
}
