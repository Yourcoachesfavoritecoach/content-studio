import { listBrands } from "@/lib/brands";
import { listLibraryItems } from "@/lib/library";
import { LibraryBrowser } from "@/components/studio/LibraryBrowser";

export default async function LibraryPage() {
  const [brands, items] = await Promise.all([listBrands("all"), listLibraryItems()]);
  return <LibraryBrowser brands={brands} initialItems={items} />;
}
