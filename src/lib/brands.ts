import { kv } from "./kv";
import type { Brand, BrandInput, BrandStatus } from "@/types";

const BRAND_KEY = (id: string) => `brand:${id}`;
const BRANDS_INDEX = "brands:index";

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  let n = 1;
  while (await kv.sismember(BRANDS_INDEX, slug)) {
    n += 1;
    slug = `${base}-${n}`;
  }
  return slug;
}

export async function listBrands(filter: BrandStatus | "all" = "active"): Promise<Brand[]> {
  const ids = await kv.smembers(BRANDS_INDEX);
  if (ids.length === 0) return [];
  const brands = await Promise.all(ids.map((id) => kv.get<Brand>(BRAND_KEY(id))));
  const filtered = brands.filter((b): b is Brand => b !== null);
  if (filter === "all") return filtered;
  return filtered.filter((b) => b.status === filter);
}

export async function getBrand(id: string): Promise<Brand | null> {
  return kv.get<Brand>(BRAND_KEY(id));
}

export async function createBrand(input: BrandInput): Promise<Brand> {
  const baseId = input.id ?? slugify(input.name);
  const id = await uniqueSlug(baseId);
  const now = new Date().toISOString();
  const brand: Brand = {
    id,
    name: input.name,
    tagline: input.tagline,
    colors: input.colors,
    fonts: input.fonts,
    logoLight: input.logoLight,
    logoDark: input.logoDark,
    voice: input.voice,
    bannedWords: input.bannedWords,
    defaultHashtags: input.defaultHashtags,
    defaultCTA: input.defaultCTA,
    audienceDescription: input.audienceDescription,
    driveFolderId: input.driveFolderId,
    status: input.status ?? "active",
    createdAt: now,
    updatedAt: now,
  };
  await kv.set(BRAND_KEY(id), brand);
  await kv.sadd(BRANDS_INDEX, id);
  return brand;
}

export async function updateBrand(
  id: string,
  patch: Partial<Omit<Brand, "id" | "createdAt">>,
): Promise<Brand | null> {
  const existing = await getBrand(id);
  if (!existing) return null;
  const updated: Brand = {
    ...existing,
    ...patch,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  await kv.set(BRAND_KEY(id), updated);
  return updated;
}

export async function archiveBrand(id: string, archived: boolean): Promise<Brand | null> {
  return updateBrand(id, { status: archived ? "archived" : "active" });
}

export async function deleteBrand(id: string): Promise<boolean> {
  const existing = await getBrand(id);
  if (!existing) return false;
  if (existing.status !== "archived") {
    throw new Error("Brand must be archived before deletion.");
  }
  await kv.del(BRAND_KEY(id));
  await kv.srem(BRANDS_INDEX, id);
  return true;
}
