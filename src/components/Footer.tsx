"use client";

import Link from "next/link";
import type { Messages } from "@/lib/i18n";

interface FooterProps {
  messages: Messages;
}

export function Footer({ messages }: FooterProps) {
  return (
    <footer className="mx-auto w-full max-w-2xl px-4 py-4">
      <nav
        aria-label="Legal and account links"
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-[var(--muted)]"
      >
        <Link
          href="/privacy"
          className="hover:text-[var(--fg)] hover:underline underline-offset-2"
        >
          {messages.footer.privacyPolicy}
        </Link>
        <a
          href="https://www.youtube.com/t/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[var(--fg)] hover:underline underline-offset-2"
        >
          {messages.footer.youtubeTerms}
        </a>
        <a
          href="https://myaccount.google.com/permissions"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[var(--fg)] hover:underline underline-offset-2"
        >
          {messages.footer.googleSecurity}
        </a>
      </nav>
    </footer>
  );
}
