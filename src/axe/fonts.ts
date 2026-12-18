import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Mesmas fontes (OFL) usadas nas vinhetas HyperFrames: render offline, sem Google Fonts.
export const PLAYFAIR = "Playfair Display";
export const GARAMOND = "EB Garamond";
export const MONTSERRAT = "Montserrat";

const fonts = [
  { family: PLAYFAIR, file: "PlayfairDisplay-900.woff2", weight: "900", style: "normal" },
  { family: PLAYFAIR, file: "PlayfairDisplay-700i.woff2", weight: "700", style: "italic" },
  { family: GARAMOND, file: "EBGaramond-500.woff2", weight: "500", style: "normal" },
  { family: GARAMOND, file: "EBGaramond-500i.woff2", weight: "500", style: "italic" },
  { family: MONTSERRAT, file: "Montserrat-600.woff2", weight: "600", style: "normal" },
] as const;

fonts.forEach((f) =>
  loadFont({ family: f.family, url: staticFile(`axe/fonts/${f.file}`), weight: f.weight, style: f.style }),
);
