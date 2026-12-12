import localFont from "next/font/local";

// Reutiliza os arquivos locais licenciados; não altera o wrapper aprovado do Portfolio AI.
export const consoleSans = localFont({ src: "../portfolio-ai/fonts/geist-latin.woff2", variable: "--ds-font-sans", weight: "100 900", display: "swap", fallback: ["system-ui", "sans-serif"] });
export const consoleMono = localFont({ src: "../portfolio-ai/fonts/geist-mono-latin.woff2", variable: "--ds-font-mono", weight: "100 900", display: "swap", fallback: ["ui-monospace", "monospace"] });
