"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Bookmark, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LibraryItemKind } from "@/types/library";

type Props = {
  kind: LibraryItemKind;
  brandId: string | undefined;
  title: string;
  topic?: string;
  payload: unknown;
  disabled?: boolean;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm";
};

export function SaveToLibraryButton({
  kind,
  brandId,
  title,
  topic,
  payload,
  disabled,
  variant = "outline",
  size = "default",
}: Props) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (!brandId || !title.trim()) {
      toast.error("Pick a brand and add a title.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          brandId,
          title: title.trim(),
          topic,
          payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Save failed.");
        return;
      }
      setSaved(true);
      toast.success("Saved to library.");
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Network error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleSave}
      disabled={disabled || saving || !brandId}
    >
      {saving ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Saving...
        </>
      ) : (
        <>
          <Bookmark className={`mr-2 h-4 w-4 ${saved ? "fill-current" : ""}`} />
          {saved ? "Saved" : "Save to library"}
        </>
      )}
    </Button>
  );
}
