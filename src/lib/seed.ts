const PREFIX = "studio:seed:";
const TTL_MS = 30 * 60 * 1000;

type SeedEnvelope<T> = {
  payload: T;
  createdAt: number;
};

export function putSeed<T>(payload: T): string {
  if (typeof window === "undefined") return "";
  const id = `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const env: SeedEnvelope<T> = { payload, createdAt: Date.now() };
  try {
    sessionStorage.setItem(PREFIX + id, JSON.stringify(env));
  } catch {
    return "";
  }
  return id;
}

export function takeSeed<T>(id: string): T | null {
  if (typeof window === "undefined") return null;
  const key = PREFIX + id;
  const raw = sessionStorage.getItem(key);
  if (!raw) return null;
  sessionStorage.removeItem(key);
  try {
    const env = JSON.parse(raw) as SeedEnvelope<T>;
    if (Date.now() - env.createdAt > TTL_MS) return null;
    return env.payload;
  } catch {
    return null;
  }
}
