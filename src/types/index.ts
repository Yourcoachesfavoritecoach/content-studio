export type BrandStatus = "active" | "archived";

export type BrandColors = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
};

export type BrandFonts = {
  heading: string;
  body: string;
};

export type Brand = {
  id: string;
  name: string;
  tagline: string;
  colors: BrandColors;
  fonts: BrandFonts;
  logoLight?: string;
  logoDark?: string;
  voice: string;
  bannedWords: string[];
  defaultHashtags: string[];
  defaultCTA: string;
  audienceDescription: string;
  driveFolderId?: string;
  status: BrandStatus;
  createdAt: string;
  updatedAt: string;
};

export type BrandInput = Omit<Brand, "id" | "createdAt" | "updatedAt" | "status"> & {
  id?: string;
  status?: BrandStatus;
};
