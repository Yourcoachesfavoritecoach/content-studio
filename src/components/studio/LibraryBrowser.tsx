"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Image as ImageIcon, Layers, Type, Video, FolderOpen } from "lucide-react";
import type { Brand } from "@/types";
import type { LibraryItem, LibraryItemKind } from "@/types/library";

type Props = {
  brands: Brand[];
  initialItems: LibraryItem[];
};

const KIND_OPTIONS: ReadonlyArray<{ value: LibraryItemKind | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "caption", label: "Captions" },
  { value: "static", label: "Static posts" },
  { value: "carousel", label: "Carousels" },
  { value: "video", label: "Videos" },
];

const KIND_ICON: Record<LibraryItemKind, typeof Type> = {
  caption: Type,
  static: ImageIcon,
  carousel: Layers,
  video: Video,
};

const KIND_LABEL: Record<LibraryItemKind, string> = {
  caption: "Caption",
  static: "Static post",
  carousel: "Carousel",
  video: "Video",
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function LibraryBrowser({ brands, initialItems }: Props) {
  const [items] = useState(initialItems);
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [kindFilter, setKindFilter] = useState<LibraryItemKind | "all">("all");

  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (brandFilter !== "all" && i.brandId !== brandFilter) return false;
      if (kindFilter !== "all" && i.kind !== kindFilter) return false;
      return true;
    });
  }, [items, brandFilter, kindFilter]);

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Library</h1>
        <p className="text-sm text-muted-foreground">
          Saved captions, posts, carousels, and video kits. Open any item to re-render or copy.
        </p>
      </header>

      <section className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Brand
          </p>
          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="flex h-9 w-48 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Type
          </p>
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value as LibraryItemKind | "all")}
            className="flex h-9 w-44 rounded-md border border-input bg-background px-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {KIND_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <p className="ml-auto text-xs text-muted-foreground">
          {filtered.length} of {items.length}
        </p>
      </section>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden />
          <p className="mt-3 text-sm text-muted-foreground">
            {items.length === 0
              ? "Nothing saved yet. Generate something and tap 'Save to library'."
              : "Nothing matches these filters."}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const Icon = KIND_ICON[item.kind];
            return (
              <Link key={item.id} href={`/library/${item.id}`} className="block">
                <Card className="h-full transition-all hover:shadow-md">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                      <Badge variant="secondary" className="text-[10px] uppercase">
                        {KIND_LABEL[item.kind]}
                      </Badge>
                    </div>
                    <p className="line-clamp-3 text-sm font-medium">{item.title}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="truncate">{item.brandName}</span>
                      <span className="shrink-0">{formatDate(item.createdAt)}</span>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
