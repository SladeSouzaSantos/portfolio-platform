import localFont from "next/font/local";

export const studioSans = localFont({ src: "../portfolio-ai/fonts/geist-latin.woff2", variable: "--ds-font-sans", weight: "100 900", display: "swap", fallback: ["system-ui", "sans-serif"] });
export const studioMono = localFont({ src: "../portfolio-ai/fonts/geist-mono-latin.woff2", variable: "--ds-font-mono", weight: "100 900", display: "swap", fallback: ["ui-monospace", "monospace"] });
