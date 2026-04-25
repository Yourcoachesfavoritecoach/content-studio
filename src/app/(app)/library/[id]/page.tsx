import { notFound } from "next/navigation";
import { getLibraryItem } from "@/lib/library";
import { LibraryDetail } from "@/components/studio/LibraryDetail";

export default async function LibraryDetailPage({
  params,
}: PageProps<"/library/[id]">) {
  const { id } = await params;
  const item = await getLibraryItem(id);
  if (!item) notFound();
  return <LibraryDetail item={item} />;
}
