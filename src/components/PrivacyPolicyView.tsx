"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useLocale } from "@/hooks/useLocale";

export function PrivacyPolicyView() {
  const { locale, messages, toggleLocale } = useLocale();
  const { privacy } = messages;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-6">
      <header className="mb-8 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {privacy.backToApp}
        </Link>
        <button
          type="button"
          onClick={toggleLocale}
          aria-label={messages.languageToggleLabel}
          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--surface)]"
        >
          <span
            className={
              locale === "en"
                ? "font-medium text-[var(--fg)]"
                : "text-[var(--muted)]"
            }
          >
            EN
          </span>
          <span aria-hidden="true" className="text-white/20">
            /
          </span>
          <span
            className={
              locale === "ja"
                ? "font-medium text-[var(--fg)]"
                : "text-[var(--muted)]"
            }
          >
            日本語
          </span>
        </button>
      </header>

      <main className="flex-1 space-y-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {privacy.title}
          </h1>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {privacy.lastUpdated}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            {privacy.intro}
          </p>
        </div>

        {privacy.sections.map((section) => (
          <section key={section.heading} className="space-y-1.5">
            <h2 className="text-sm font-semibold">{section.heading}</h2>
            <p className="text-sm leading-relaxed text-[var(--muted)]">
              {section.body}
            </p>
          </section>
        ))}

        <ul className="space-y-1.5 border-t border-[var(--border)] pt-4 text-xs text-[var(--muted)]">
          <li>
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[var(--fg)]"
            >
              {privacy.youtubeTermsLabel}
            </a>
          </li>
          <li>
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[var(--fg)]"
            >
              {privacy.googlePrivacyLabel}
            </a>
          </li>
          <li>
            <a
              href="https://developers.google.com/terms/api-services-user-data-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[var(--fg)]"
            >
              {privacy.googleApiUserDataPolicyLabel}
            </a>
          </li>
          <li>
            <a
              href="https://security.google.com/settings/security/permissions"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[var(--fg)]"
            >
              {privacy.googleSecurityLabel}
            </a>
          </li>
          <li>
            <a
              href="https://github.com/R1N-K0/LikeSeek/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-[var(--fg)]"
            >
              {privacy.contactLabel}
            </a>
          </li>
        </ul>
      </main>
    </div>
  );
}
