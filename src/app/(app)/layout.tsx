import { Sidebar } from "@/components/layout/Sidebar";
import { seedBrandsIfEmpty } from "@/lib/seed-brands";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Idempotent: only seeds on first request when KV is empty.
  await seedBrandsIfEmpty();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar />
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">{children}</div>
      </main>
    </div>
  );
}
