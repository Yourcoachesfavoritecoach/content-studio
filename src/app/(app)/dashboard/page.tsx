import Link from "next/link";
import { listBrands } from "@/lib/brands";
import { BrandPicker } from "@/components/studio/BrandPicker";
import { Card, CardContent } from "@/components/ui/card";
import { Image as ImageIcon, Layers, Video, Type } from "lucide-react";

const TRACKS = [
  {
    href: "/static",
    title: "Static Post",
    description: "Single image, on-brand, ready to post.",
    icon: ImageIcon,
  },
  {
    href: "/carousel",
    title: "Carousel",
    description: "3 to 10 slides, brand-aligned, with caption.",
    icon: Layers,
  },
  {
    href: "/video",
    title: "Video Kit",
    description: "Script, title card, end card, on-screen plan.",
    icon: Video,
  },
  {
    href: "/caption",
    title: "Caption Generator",
    description: "Three caption variations on any topic.",
    icon: Type,
  },
];

export default async function DashboardPage() {
  const brands = await listBrands("active");

  return (
    <div className="space-y-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Make something today.</h1>
        <p className="text-sm text-muted-foreground">
          Pick a track. The tool handles dimensions, colors, and voice.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Brands
        </h2>
        <BrandPicker brands={brands} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Tracks
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {TRACKS.map((track) => {
            const Icon = track.icon;
            return (
              <Link key={track.href} href={track.href} className="block">
                <Card className="h-full transition-all hover:shadow-md">
                  <CardContent className="flex items-start gap-4 p-5">
                    <div className="rounded-md border bg-muted p-2">
                      <Icon className="h-5 w-5" aria-hidden />
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium">{track.title}</p>
                      <p className="text-sm text-muted-foreground">{track.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
