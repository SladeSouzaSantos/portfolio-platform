import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import messages from "@/utils/pt-BR.json";
import { themeInitializationScript } from "@/lib/theme";
import { motionInitializationScript } from "@/lib/motion-preference";
import { AmbientBackground } from "@/components/AmbientBackground";
import { RouteTransition } from "@/components/RouteTransition";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: messages.PLATFORM_NAME,
    template: `%s | ${messages.PLATFORM_NAME}`,
  },
  description: messages.PLATFORM_DESCRIPTION,
  // Evita a busca automática pelo favicon demonstrativo removido.
  icons: { icon: "data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%201%201%22/%3E" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script id="portfolio-theme" dangerouslySetInnerHTML={{ __html: themeInitializationScript }} />
        <script id="portfolio-motion" dangerouslySetInnerHTML={{ __html: motionInitializationScript }} />
      </head>
      <body className="isolate flex min-h-screen flex-col bg-background font-sans text-body text-foreground selection:bg-selection selection:text-selection-foreground">
        <AmbientBackground />
        <Header />
        <Sidebar />
        <main
          id="main-content"
          aria-labelledby="page-title"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 space-y-ds-lg px-ds-lg py-ds-3xl sm:px-ds-2xl lg:px-ds-3xl lg:py-ds-4xl"
        >
          <RouteTransition>{children}</RouteTransition>
        </main>
        <Footer />
      </body>
    </html>
  );
}
