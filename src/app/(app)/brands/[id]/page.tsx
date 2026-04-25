import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getBrand } from "@/lib/brands";
import { BrandForm } from "@/components/studio/BrandForm";
import { Badge } from "@/components/ui/badge";

export default async function EditBrandPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const brand = await getBrand(id);
  if (!brand) notFound();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link
          href="/brands"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to brands
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{brand.name}</h1>
          <Badge variant={brand.status === "active" ? "default" : "secondary"}>
            {brand.status}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Updated {new Date(brand.updatedAt).toLocaleString()}
        </p>
      </header>
      <BrandForm mode="edit" brand={brand} />
    </div>
  );
}
