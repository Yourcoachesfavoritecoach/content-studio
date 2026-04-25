"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Quote, Megaphone, Hash, ListOrdered, Image as ImageIcon } from "lucide-react";
import type { TemplateId } from "@/lib/render/templates";

const TEMPLATES: ReadonlyArray<{
  id: TemplateId;
  name: string;
  hint: string;
  icon: typeof Quote;
}> = [
  { id: "quote", name: "Quote", hint: "Bold statement on brand color.", icon: Quote },
  { id: "hook", name: "Hook + Sub", hint: "Headline plus 1-2 line subhead.", icon: Megaphone },
  { id: "stat", name: "Stat", hint: "Big number with context.", icon: Hash },
  { id: "steps", name: "Steps", hint: "Title + 3-5 numbered steps.", icon: ListOrdered },
  { id: "photo", name: "Photo + Headline", hint: "Full-bleed photo with overlay.", icon: ImageIcon },
];

type Props = {
  selected: TemplateId;
  onChange: (id: TemplateId) => void;
};

export function TemplatePicker({ selected, onChange }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {TEMPLATES.map((t) => {
        const Icon = t.icon;
        const isActive = t.id === selected;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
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
                <p className="text-sm font-medium">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.hint}</p>
              </CardContent>
            </Card>
          </button>
        );
      })}
    </div>
  );
}
