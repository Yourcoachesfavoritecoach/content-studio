"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { SLIDE_TYPES, type SlideInput, type SlideType } from "@/lib/render/carousel-types";

const TYPE_LABEL: Record<SlideType, string> = {
  cover: "Cover",
  hook: "Hook",
  list: "List",
  quote: "Quote",
  cta: "CTA",
};

type Props = {
  index: number;
  total: number;
  slide: SlideInput;
  onChange: (slide: SlideInput) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
};

export function SlideEditor({
  index,
  total,
  slide,
  onChange,
  onMoveUp,
  onMoveDown,
  onRemove,
}: Props) {
  function set<K extends keyof SlideInput>(key: K, value: SlideInput[K]) {
    onChange({ ...slide, [key]: value });
  }

  function setItem(i: number, value: string) {
    const items = [...(slide.items ?? [])];
    items[i] = value;
    onChange({ ...slide, items });
  }

  function addItem() {
    const items = [...(slide.items ?? []), ""];
    onChange({ ...slide, items });
  }

  function removeLastItem() {
    const items = (slide.items ?? []).slice(0, -1);
    onChange({ ...slide, items });
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-foreground px-2 text-xs font-semibold text-background">
              {index + 1}
            </span>
            <Select
              value={slide.type}
              onValueChange={(v) => set("type", v as SlideType)}
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue>{TYPE_LABEL[slide.type]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {SLIDE_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {TYPE_LABEL[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={onMoveUp}
              disabled={index === 0}
              aria-label="Move slide up"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={onMoveDown}
              disabled={index === total - 1}
              aria-label="Move slide down"
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={onRemove}
              disabled={total <= 1}
              aria-label="Delete slide"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`headline-${index}`}>Headline</Label>
          <Textarea
            id={`headline-${index}`}
            value={slide.headline}
            onChange={(e) => set("headline", e.target.value)}
            placeholder={
              slide.type === "quote"
                ? "The quote itself."
                : slide.type === "cta"
                  ? "Want the breakdown?"
                  : "The line that earns the swipe."
            }
            className="min-h-[60px]"
          />
        </div>

        {slide.type === "cover" && (
          <div className="space-y-1.5">
            <Label htmlFor={`subhead-${index}`}>Subhead</Label>
            <Textarea
              id={`subhead-${index}`}
              value={slide.subhead ?? ""}
              onChange={(e) => set("subhead", e.target.value)}
              placeholder="One line that frames the topic."
              className="min-h-[60px]"
            />
          </div>
        )}

        {slide.type === "hook" && (
          <div className="space-y-1.5">
            <Label htmlFor={`body-${index}`}>Body</Label>
            <Textarea
              id={`body-${index}`}
              value={slide.body ?? ""}
              onChange={(e) => set("body", e.target.value)}
              placeholder="One or two sentences that earn the swipe."
              className="min-h-[60px]"
            />
          </div>
        )}

        {slide.type === "list" && (
          <div className="space-y-2">
            <Label>Items (max 6)</Label>
            {((slide.items ?? []).length === 0 ? [""] : slide.items!).map((item, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="mt-2 w-6 shrink-0 text-sm text-muted-foreground">
                  {i + 1}.
                </span>
                <Input
                  value={item}
                  onChange={(e) => setItem(i, e.target.value)}
                  placeholder={`Point ${i + 1}`}
                />
              </div>
            ))}
            <div className="flex gap-2">
              {(slide.items ?? []).length < 6 && (
                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                  + Add item
                </Button>
              )}
              {(slide.items ?? []).length > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={removeLastItem}
                >
                  Remove last
                </Button>
              )}
            </div>
          </div>
        )}

        {slide.type === "quote" && (
          <div className="space-y-1.5">
            <Label htmlFor={`attribution-${index}`}>Attribution (optional)</Label>
            <Input
              id={`attribution-${index}`}
              value={slide.attribution ?? ""}
              onChange={(e) => set("attribution", e.target.value)}
              placeholder="Dave Dunham"
            />
          </div>
        )}

        {slide.type === "cta" && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor={`body-${index}`}>Body</Label>
              <Textarea
                id={`body-${index}`}
                value={slide.body ?? ""}
                onChange={(e) => set("body", e.target.value)}
                placeholder="Tell them what they get and why now."
                className="min-h-[60px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`cta-${index}`}>Button text (optional)</Label>
              <Input
                id={`cta-${index}`}
                value={slide.cta ?? ""}
                onChange={(e) => set("cta", e.target.value)}
                placeholder="Book a free consult"
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
