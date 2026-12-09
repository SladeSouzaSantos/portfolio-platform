import Link from "next/link";
import messages from "@/utils/pt-BR.json";

export function Header() {
  return (
    <header>
      <a href="#main-content">{messages.PLATFORM_SKIP_TO_CONTENT}</a>
      <p>
        <Link href="/">{messages.PLATFORM_NAME}</Link>
      </p>
    </header>
  );
}
