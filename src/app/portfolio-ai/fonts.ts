import localFont from "next/font/local";

// Aplicadas apenas ao wrapper do Portfolio AI; os demais produtos mantêm seus fallbacks.
export const careerSans = localFont({
  src: "./fonts/geist-latin.woff2",
  variable: "--ds-font-sans",
  weight: "100 900",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

export const careerMono = localFont({
  src: "./fonts/geist-mono-latin.woff2",
  variable: "--ds-font-mono",
  weight: "100 900",
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
});
