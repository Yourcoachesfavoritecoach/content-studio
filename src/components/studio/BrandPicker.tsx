"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Brand } from "@/types";

const LAST_USED_KEY = "studio:last-brand-id";

type Props = {
  brands: Brand[];
  onSelect?: (brand: Brand) => void;
  selectedId?: string;
};

export function BrandPicker({ brands, onSelect, selectedId: controlledId }: Props) {
  const [internalId, setInternalId] = useState<string | undefined>(undefined);
  const selectedId = controlledId ?? internalId;
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (controlledId || hydratedRef.current) return;
    if (typeof window === "undefined") return;
    const last = localStorage.getItem(LAST_USED_KEY);
    if (!last) return;
    const match = brands.find((b) => b.id === last);
    if (match) {
      hydratedRef.current = true;
      setInternalId(match.id);
      onSelect?.(match);
    }
  }, [brands, controlledId, onSelect]);

  const handleSelect = (brand: Brand) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(LAST_USED_KEY, brand.id);
    }
    setInternalId(brand.id);
    onSelect?.(brand);
  };

  if (brands.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No active brands yet. Create one to get started.
        </p>
        <Link
          href="/brands/new"
          className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
        >
          + New Brand
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {brands.map((brand) => {
          const isActive = brand.id === selectedId;
          return (
            <button
              key={brand.id}
              type="button"
              onClick={() => handleSelect(brand)}
              className="text-left"
              aria-pressed={isActive}
            >
              <Card
                className={`transition-all hover:shadow-md ${
                  isActive ? "ring-2 ring-foreground" : ""
                }`}
              >
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-10 w-10 shrink-0 rounded-md border"
                      style={{ backgroundColor: brand.colors.primary }}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{brand.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{brand.tagline}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[brand.colors.primary, brand.colors.secondary, brand.colors.accent].map(
                      (c) => (
                        <span
                          key={c}
                          className="inline-block h-3 w-6 rounded-sm border"
                          style={{ backgroundColor: c }}
                          aria-hidden
                        />
                      ),
                    )}
                    {isActive && (
                      <Badge variant="default" className="ml-auto text-[10px]">
                        Selected
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </button>
          );
        })}
      </div>
      <div className="text-right">
        <Link
          href="/brands"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Manage Brands →
        </Link>
      </div>
    </div>
  );
}
