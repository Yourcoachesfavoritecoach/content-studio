import { listBrands } from "@/lib/brands";
import { StartStudio } from "@/components/studio/StartStudio";

export default async function StartPage() {
  const brands = await listBrands("active");
  return <StartStudio brands={brands} />;
}
