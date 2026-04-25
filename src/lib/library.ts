import { kv } from "./kv";
import type { LibraryItem, LibraryItemInput, LibraryItemKind } from "@/types/library";

const ITEM_KEY = (id: string) => `library:item:${id}`;
const LIBRARY_INDEX = "library:index";

function newId(): string {
  return `lib_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export type LibraryFilter = {
  brandId?: string;
  kind?: LibraryItemKind;
};

export async function listLibraryItems(filter: LibraryFilter = {}): Promise<LibraryItem[]> {
  const ids = await kv.smembers(LIBRARY_INDEX);
  if (ids.length === 0) return [];
  const items = await Promise.all(ids.map((id) => kv.get<LibraryItem>(ITEM_KEY(id))));
  const present = items.filter((i): i is LibraryItem => i !== null);
  const filtered = present.filter((i) => {
    if (filter.brandId && i.brandId !== filter.brandId) return false;
    if (filter.kind && i.kind !== filter.kind) return false;
    return true;
  });
  return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getLibraryItem(id: string): Promise<LibraryItem | null> {
  return kv.get<LibraryItem>(ITEM_KEY(id));
}

export async function createLibraryItem(input: LibraryItemInput): Promise<LibraryItem> {
  const id = newId();
  const item: LibraryItem = {
    id,
    kind: input.kind,
    brandId: input.brandId,
    brandName: input.brandName,
    title: input.title,
    topic: input.topic,
    payload: input.payload,
    createdAt: new Date().toISOString(),
  };
  await kv.set(ITEM_KEY(id), item);
  await kv.sadd(LIBRARY_INDEX, id);
  return item;
}

export async function deleteLibraryItem(id: string): Promise<boolean> {
  const existing = await getLibraryItem(id);
  if (!existing) return false;
  await kv.del(ITEM_KEY(id));
  await kv.srem(LIBRARY_INDEX, id);
  return true;
}
