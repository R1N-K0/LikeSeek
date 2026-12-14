"use client";

import Link from "next/link";
import type { Messages } from "@/lib/i18n";

interface FooterProps {
  messages: Messages;
}

export function Footer({ messages }: FooterProps) {
  return (
    <footer className="mx-auto w-full max-w-2xl px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Legal"
        className="flex items-center justify-center text-[11px] text-[var(--muted)]"
      >
        <Link
          href="/privacy"
          className="hover:text-[var(--fg)] hover:underline underline-offset-2"
        >
          {messages.footer.privacyPolicy}
        </Link>
      </nav>
    </footer>
  );
}
