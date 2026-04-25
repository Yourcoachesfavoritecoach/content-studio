import { Suspense } from "react";
import { listBrands } from "@/lib/brands";
import { CaptionGenerator } from "@/components/studio/CaptionGenerator";

export default async function CaptionPage() {
  const brands = await listBrands("active");
  return (
    <Suspense fallback={null}>
      <CaptionGenerator brands={brands} />
    </Suspense>
  );
}
