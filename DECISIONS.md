# Decisions

Living log of choices made during the build that diverge from the original spec, or that the spec deferred to the implementer. Newest at the top.

---

## 2026-04-25 — Phase 1

### Hosting target: DigitalOcean App Platform (not Vercel)
Spec assumes Vercel. Dave doesn't have a Vercel account but does have DigitalOcean. The app is built to be portable so swap is painless: Next.js is the framework, the storage layer is fully abstracted (see below), and we'll add an `app.yaml` for App Platform when we hit Phase 10.

Plan for prod:
- **App hosting**: DigitalOcean App Platform (Node.js / Next.js builder)
- **KV / Redis**: Either DigitalOcean Managed Redis (cheapest tier ~$15/mo) or Upstash Redis (free tier, HTTP-based) — pick at deploy time based on what performs better
- **Blob / file storage**: DigitalOcean Spaces (S3-compatible, ~$5/mo for 250GB)

### Versions installed
`create-next-app@latest` brought down newer than the spec named:
- **Next.js 16.2.4** (spec said 14)
- **React 19.2.4**
- **Tailwind 4** (spec said 3.x style)

Phase 1 is compatible with all of these. Notes:
- Next 16 makes `params` and `searchParams` async in pages/layouts. We'll `await` them when we add dynamic routes (Phase 4 brand edit, Phase 8 template edit).
- shadcn/ui works with Tailwind 4 — installed cleanly.

### Storage abstraction (`src/lib/kv.ts`)
KV-style interface with two adapters:
- `MemoryKV` — Map-based, in-process. Default. Resets on dev server restart.
- `RedisKV` (stub) — to be implemented when we wire prod. Lazy-imports `ioredis` so dev doesn't need it.

Switch via env var `KV_DRIVER=memory|redis`. Singleton cached on `globalThis` so Next dev hot reloads don't blow away seeded brands.

This means **Phase 1 ships fully working with zero external services**. No Redis, no Spaces, no API keys required to boot the app.

### Storage abstraction (Blob)
Not implemented yet. Will land in Phase 4 (logo upload) with the same two-adapter pattern: `LocalFsBlob` (dev) and `S3CompatibleBlob` (prod, points at DO Spaces).

### Seed brand data
Spec section 5.2 marked several values `// TODO: confirm` (Dave Dunham tagline, MaxLife colors/tagline, STRX FD colors/tagline, Drive folder IDs). Seeded with the spec's placeholders verbatim and tagged with `// TODO: confirm` comments in `src/lib/seed-brands.ts`. We confirm each as we get to Phase 4 brand-form editing.

### Drive folder IDs
All four seed brands have `driveFolderId: undefined` for now. The Drive integration ships in Phase 5. Phase 4 brand-form will let Heather paste the IDs when she connects each brand's folder.

### Phase 1 scope cut
The brand list page (`/brands`) is partially implemented — it reads and displays seeded brands so Phase 1 can prove end-to-end data flow, but the "+ New Brand" form and edit flow ship in Phase 4 as planned. Same shape for the templates list page.
