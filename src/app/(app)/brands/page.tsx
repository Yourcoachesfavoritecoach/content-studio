import Link from "next/link";
import { listBrands } from "@/lib/brands";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export default async function BrandsPage() {
  const brands = await listBrands("all");
  const active = brands.filter((b) => b.status === "active");
  const archived = brands.filter((b) => b.status === "archived");

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Brands</h1>
          <p className="text-sm text-muted-foreground">
            {active.length} active · {archived.length} archived
          </p>
        </div>
        <Link href="/brands/new" className={buttonVariants()}>
          + New Brand
        </Link>
      </header>

      {brands.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center">
          <p className="text-sm text-muted-foreground">No brands yet.</p>
          <Link
            href="/brands/new"
            className={`${buttonVariants({ variant: "outline" })} mt-4`}
          >
            + Create your first brand
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {brands.map((brand) => (
            <Card key={brand.id} className="overflow-hidden">
              <div
                className="h-3 w-full"
                style={{
                  background: `linear-gradient(90deg, ${brand.colors.primary} 0 33%, ${brand.colors.secondary} 33% 66%, ${brand.colors.accent} 66% 100%)`,
                }}
              />
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{brand.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{brand.tagline}</p>
                  </div>
                  <Badge variant={brand.status === "active" ? "default" : "secondary"}>
                    {brand.status}
                  </Badge>
                </div>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {brand.audienceDescription}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Link
                    href={`/brands/${brand.id}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Edit
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="rounded-md border bg-muted/40 p-4 text-xs text-muted-foreground">
        Brand creation, editing, archive, and Drive connection ship in Phase 4. The four seeded
        brands above are live data and read by every other track.
      </div>
    </div>
  );
}
