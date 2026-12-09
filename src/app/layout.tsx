import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import messages from "@/utils/pt-BR.json";

export const metadata: Metadata = {
  title: {
    default: messages.PLATFORM_NAME,
    template: `%s | ${messages.PLATFORM_NAME}`,
  },
  description: messages.PLATFORM_DESCRIPTION,
  // Evita a busca automática pelo favicon demonstrativo removido.
  icons: { icon: "data:," },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR">
      <body>
        <Header />
        <Sidebar />
        <main id="main-content" aria-labelledby="page-title" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
