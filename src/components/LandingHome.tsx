"use client";

import { useRef, type PointerEvent } from "react";
import type { Locale } from "@/types/video";
import type { Messages } from "@/lib/i18n";
import { BrandMark } from "./BrandMark";
import { Footer } from "./Footer";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface LandingHomeProps {
  locale: Locale;
  messages: Messages;
  onSignIn: () => void;
  onToggleLocale: () => void;
}

const THUMBS_UP_PATH =
  "M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z";

const THUMB_SVG_CLASS =
  "likeseek-thumb-drift absolute -right-24 -bottom-16 h-[380px] w-[380px] sm:-right-20 sm:top-1/2 sm:bottom-auto sm:-mt-[270px] sm:h-[540px] sm:w-[540px]";

export function LandingHome({
  locale,
  messages,
  onSignIn,
  onToggleLocale,
}: LandingHomeProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const el = containerRef.current;
    if (!el) return;
    el.style.setProperty("--lx", `${Math.round(event.clientX)}px`);
    el.style.setProperty("--ly", `${Math.round(event.clientY)}px`);
  };

  const [line1, line2] = messages.taglineLines;

  const spotlightMask =
    "radial-gradient(circle 220px at var(--lx) var(--ly), #000 0%, rgba(0, 0, 0, 0.45) 55%, transparent 100%)";

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      className="likeseek-landing relative flex min-h-dvh flex-col overflow-hidden"
      style={{
        backgroundImage:
          "radial-gradient(520px circle at var(--lx) var(--ly), rgba(185, 28, 28, 0.2), rgba(127, 29, 29, 0.07) 40%, transparent 72%), radial-gradient(75% 50% at 86% 92%, rgba(69, 10, 10, 0.32), transparent 65%)",
      }}
    >
      {/* Quiet base ThumbsUp silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden select-none"
      >
        <svg viewBox="0 0 24 24" fill="none" className={THUMB_SVG_CLASS}>
          <path
            d={THUMBS_UP_PATH}
            fill="rgba(69, 10, 10, 0.12)"
            stroke="rgba(220, 38, 38, 0.24)"
            strokeWidth="0.42"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Seamless crimson highlight revealed softly under the cursor */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden select-none"
        style={{
          WebkitMaskImage: spotlightMask,
          maskImage: spotlightMask,
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" className={THUMB_SVG_CLASS}>
          <path
            d={THUMBS_UP_PATH}
            fill="rgba(185, 28, 28, 0.22)"
            stroke="rgba(239, 68, 68, 0.72)"
            strokeWidth="0.48"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <header className="relative z-10 flex w-full items-center justify-between px-5 py-5 sm:px-8">
        <div className="inline-flex items-center gap-2.5">
          <BrandMark size={24} />
          <span className="text-sm font-medium tracking-tight text-[var(--fg)]">
            {messages.appName}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleLocale}
          aria-label={messages.languageToggleLabel}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-[var(--surface)]"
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

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 pb-20">
        <h1 className="text-3xl font-semibold tracking-tight leading-[1.25] text-[var(--fg)] sm:text-5xl sm:leading-[1.18]">
          <span className="block">{line1}</span>
          <span className="block">{line2}</span>
        </h1>

        <div className="mt-9">
          <GoogleSignInButton
            label={messages.signInWithGoogle}
            onClick={onSignIn}
          />
        </div>
      </main>

      <div className="relative z-10">
        <Footer messages={messages} />
      </div>
    </div>
  );
}
