/**
 * KV storage abstraction.
 *
 * Adapters:
 *   - "memory" (default in dev)        — process-local Map. Resets on server restart.
 *   - "redis"                          — ioredis client. Used in prod (DigitalOcean Managed Redis or Upstash).
 *
 * Select via env var KV_DRIVER. Defaults to "memory".
 *
 * Surface mirrors the small subset of Vercel KV / Upstash we actually need so we can swap providers later
 * without touching call sites.
 */

export interface KVStore {
  get<T = unknown>(key: string): Promise<T | null>;
  set<T = unknown>(key: string, value: T): Promise<void>;
  del(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  // List operations for indexes
  sadd(key: string, ...members: string[]): Promise<void>;
  srem(key: string, ...members: string[]): Promise<void>;
  smembers(key: string): Promise<string[]>;
  sismember(key: string, member: string): Promise<boolean>;
}

class MemoryKV implements KVStore {
  private store = new Map<string, string>();
  private sets = new Map<string, Set<string>>();

  async get<T = unknown>(key: string): Promise<T | null> {
    const raw = this.store.get(key);
    if (raw === undefined) return null;
    return JSON.parse(raw) as T;
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    this.store.set(key, JSON.stringify(value));
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
    this.sets.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key) || this.sets.has(key);
  }

  async sadd(key: string, ...members: string[]): Promise<void> {
    const set = this.sets.get(key) ?? new Set<string>();
    for (const m of members) set.add(m);
    this.sets.set(key, set);
  }

  async srem(key: string, ...members: string[]): Promise<void> {
    const set = this.sets.get(key);
    if (!set) return;
    for (const m of members) set.delete(m);
  }

  async smembers(key: string): Promise<string[]> {
    return Array.from(this.sets.get(key) ?? []);
  }

  async sismember(key: string, member: string): Promise<boolean> {
    return this.sets.get(key)?.has(member) ?? false;
  }
}

// Singleton: survives across Next.js dev hot reloads via globalThis caching.
declare global {
  // eslint-disable-next-line no-var
  var __studio_kv: KVStore | undefined;
}

function buildKV(): KVStore {
  const driver = process.env.KV_DRIVER ?? "memory";

  if (driver === "redis") {
    // Lazy import keeps ioredis out of the dev bundle until prod opts in.
    throw new Error(
      "Redis driver not yet wired up. Install ioredis and implement RedisKV in lib/kv.ts before deploy.",
    );
  }

  return new MemoryKV();
}

export const kv: KVStore = globalThis.__studio_kv ?? (globalThis.__studio_kv = buildKV());
