/**
 * Next.js calls register() exactly once when the server boots.
 * Use it to seed the brand library so prod doesn't start empty.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { seedBrandsIfEmpty } = await import("./lib/seed-brands");
  await seedBrandsIfEmpty();
}
