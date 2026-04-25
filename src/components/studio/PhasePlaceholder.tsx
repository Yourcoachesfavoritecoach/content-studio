import { listBrands } from "@/lib/brands";
import { BrandPicker } from "@/components/studio/BrandPicker";

type Props = {
  title: string;
  description: string;
  phase: string;
  showBrandPicker?: boolean;
};

export async function PhasePlaceholder({ title, description, phase, showBrandPicker = true }: Props) {
  const brands = showBrandPicker ? await listBrands("active") : [];
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </header>

      {showBrandPicker && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Brand
          </h2>
          <BrandPicker brands={brands} />
        </section>
      )}

      <div className="rounded-md border bg-muted/40 p-5 text-sm">
        <p className="font-medium">Builds in {phase}.</p>
        <p className="mt-1 text-muted-foreground">
          The brand picker above is wired to live data. Generation, preview, and export ship in {phase}.
        </p>
      </div>
    </div>
  );
}
