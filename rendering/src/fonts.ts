/**
 * Font loading via @remotion/google-fonts.
 * Import this file once (in Video.tsx) to ensure fonts are loaded before rendering.
 */

import { loadFont as loadNotoSansSC } from "@remotion/google-fonts/NotoSansSC";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

// Load Noto Sans SC — Chinese body/title text
// Weights: 400 (normal), 600 (semi-bold), 700 (bold)
const notoSansSC = loadNotoSansSC("normal", {
  weights: ["400", "500", "700"],
  subsets: ["chinese-simplified", "latin"],
});

// Load JetBrains Mono — code text
const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["400", "500", "700"],
  subsets: ["latin", "latin-ext"],
});

export const fontFamilies = {
  chinese: notoSansSC.fontFamily,
  code: jetBrainsMono.fontFamily,
};
