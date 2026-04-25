import { listBrands } from "@/lib/brands";
import { VideoKitBuilder } from "@/components/studio/VideoKitBuilder";

export default async function VideoKitPage() {
  const brands = await listBrands("active");
  return <VideoKitBuilder brands={brands} />;
}
