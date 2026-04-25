import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { BrandForm } from "@/components/studio/BrandForm";

export default function NewBrandPage() {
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
        <h1 className="text-2xl font-semibold tracking-tight">New brand</h1>
        <p className="text-sm text-muted-foreground">
          Voice, colors, fonts, and defaults that drive every generator.
        </p>
      </header>
      <BrandForm mode="create" />
    </div>
  );
}
