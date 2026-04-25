import { readFile } from "node:fs/promises";
import path from "node:path";

export type SatoriFont = {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 700;
  style: "normal";
};

const FONT_PATHS = {
  Inter: {
    400: "node_modules/@fontsource/inter/files/inter-latin-400-normal.woff",
    700: "node_modules/@fontsource/inter/files/inter-latin-700-normal.woff",
  },
  "Barlow Condensed": {
    400: "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-400-normal.woff",
    700: "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff",
  },
} as const;

let cachedFonts: SatoriFont[] | null = null;

export async function loadFonts(): Promise<SatoriFont[]> {
  if (cachedFonts) return cachedFonts;

  const root = process.cwd();
  const families = Object.entries(FONT_PATHS) as Array<
    [keyof typeof FONT_PATHS, (typeof FONT_PATHS)[keyof typeof FONT_PATHS]]
  >;

  const loaded: SatoriFont[] = [];
  for (const [name, weights] of families) {
    for (const weight of [400, 700] as const) {
      const buf = await readFile(path.join(root, weights[weight]));
      loaded.push({
        name,
        data: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer,
        weight,
        style: "normal",
      });
    }
  }

  cachedFonts = loaded;
  return loaded;
}
