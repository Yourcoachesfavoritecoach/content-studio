import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import type { ReactElement } from "react";
import { loadFonts } from "./fonts";

export const POST_WIDTH = 1080;
export const POST_HEIGHT = 1350;

export async function renderJSXtoPNG(jsx: ReactElement): Promise<Buffer> {
  const fonts = await loadFonts();
  const svg = await satori(jsx, {
    width: POST_WIDTH,
    height: POST_HEIGHT,
    fonts,
  });
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: POST_WIDTH },
  });
  return Buffer.from(resvg.render().asPng());
}
