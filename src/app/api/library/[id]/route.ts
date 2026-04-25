import { NextResponse } from "next/server";
import { deleteLibraryItem, getLibraryItem } from "@/lib/library";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  { params }: RouteContext<"/api/library/[id]">,
) {
  const { id } = await params;
  const item = await getLibraryItem(id);
  if (!item) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function DELETE(
  _req: Request,
  { params }: RouteContext<"/api/library/[id]">,
) {
  const { id } = await params;
  const ok = await deleteLibraryItem(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
