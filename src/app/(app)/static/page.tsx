import { listBrands } from "@/lib/brands";
import { StaticPostBuilder } from "@/components/studio/StaticPostBuilder";

export default async function StaticPostPage() {
  const brands = await listBrands("active");
  return <StaticPostBuilder brands={brands} />;
}
