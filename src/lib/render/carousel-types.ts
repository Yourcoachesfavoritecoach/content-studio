export const SLIDE_TYPES = ["cover", "hook", "list", "quote", "cta"] as const;
export type SlideType = (typeof SLIDE_TYPES)[number];

export type SlideInput = {
  type: SlideType;
  headline: string;
  subhead?: string;
  body?: string;
  items?: string[];
  attribution?: string;
  cta?: string;
};
