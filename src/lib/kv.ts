/**
 * KV storage abstraction.
 *
 * Adapters:
 *   - "memory" (default in dev) — process-local Map. Resets on server restart.
 *   - "redis"                   — ioredis. REDIS_URL controls the connection (default redis://localhost:6379).
 *
 * Select via env var KV_DRIVER. Defaults to "memory".
 */

import type { Redis } from "ioredis";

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

class RedisKV implements KVStore {
  constructor(private client: Redis) {}

  async get<T = unknown>(key: string): Promise<T | null> {
    const raw = await this.client.get(key);
    if (raw === null) return null;
    return JSON.parse(raw) as T;
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    await this.client.set(key, JSON.stringify(value));
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) > 0;
  }

  async sadd(key: string, ...members: string[]): Promise<void> {
    if (members.length === 0) return;
    await this.client.sadd(key, ...members);
  }

  async srem(key: string, ...members: string[]): Promise<void> {
    if (members.length === 0) return;
    await this.client.srem(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    return this.client.smembers(key);
  }

  async sismember(key: string, member: string): Promise<boolean> {
    return (await this.client.sismember(key, member)) === 1;
  }
}

function buildKV(): KVStore {
  const driver = process.env.KV_DRIVER ?? "memory";

  if (driver === "redis") {
    // Lazy require keeps ioredis out of the bundle until prod opts in.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const IORedis = require("ioredis").default as typeof import("ioredis").default;
    const url = process.env.REDIS_URL ?? "redis://localhost:6379";
    const client = new IORedis(url, {
      maxRetriesPerRequest: 3,
      lazyConnect: false,
    });
    client.on("error", (err) => {
      console.error("[kv] redis error:", err.message);
    });
    return new RedisKV(client);
  }

  return new MemoryKV();
}

export const kv: KVStore = globalThis.__studio_kv ?? (globalThis.__studio_kv = buildKV());
