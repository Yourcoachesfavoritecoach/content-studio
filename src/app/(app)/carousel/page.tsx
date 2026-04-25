import { Suspense } from "react";
import { listBrands } from "@/lib/brands";
import { CarouselBuilder } from "@/components/studio/CarouselBuilder";

export default async function CarouselPage() {
  const brands = await listBrands("active");
  return (
    <Suspense fallback={null}>
      <CarouselBuilder brands={brands} />
    </Suspense>
  );
}
