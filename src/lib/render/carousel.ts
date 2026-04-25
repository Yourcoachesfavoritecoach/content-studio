import type { Brand } from "@/types";
import { renderJSXtoPNG } from "./png";
import { renderSlide, type SlideInput } from "./carousel-templates";

const BOOKEND_BRANDS = new Set(["the-coaching-dept"]);

export type CarouselRenderInput = {
  brand: Brand;
  slides: SlideInput[];
};

export type CarouselRenderResult = {
  pngs: Buffer[];
  totalSlides: number;
  bookendApplied: boolean;
};

export function applyBookends(brand: Brand, slides: SlideInput[]): {
  slides: SlideInput[];
  applied: boolean;
} {
  if (!BOOKEND_BRANDS.has(brand.id)) return { slides, applied: false };
  if (slides.length === 0) return { slides, applied: false };

  const first = slides[0];
  const last = slides[slides.length - 1];

  const next = [...slides];
  let applied = false;

  if (first.type !== "cover") {
    next.unshift({
      type: "cover",
      headline: brand.tagline,
      subhead: undefined,
    });
    applied = true;
  }
  if (last.type !== "cta") {
    next.push({
      type: "cta",
      headline: "Want the breakdown?",
      body: brand.audienceDescription,
      cta: brand.defaultCTA,
    });
    applied = true;
  }

  return { slides: next, applied };
}

export async function renderCarousel(input: CarouselRenderInput): Promise<CarouselRenderResult> {
  const { brand } = input;
  const { slides, applied } = applyBookends(brand, input.slides);
  const total = slides.length;

  const pngs: Buffer[] = [];
  for (let i = 0; i < slides.length; i++) {
    const isBookend =
      applied && BOOKEND_BRANDS.has(brand.id) && (i === 0 || i === slides.length - 1);
    const jsx = renderSlide({
      slide: slides[i],
      brand,
      index: i,
      total,
      isBookend,
    });
    pngs.push(await renderJSXtoPNG(jsx));
  }

  return { pngs, totalSlides: total, bookendApplied: applied };
}
