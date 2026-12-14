"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Globe,
  LogOut,
  RefreshCw,
  Shield,
  Trash2,
  User,
} from "lucide-react";
import type {
  AuthStatus,
  Locale,
  SyncStatus,
  YouTubeChannelProfile,
} from "@/types/video";
import type { Messages } from "@/lib/i18n";
import { BrandMark } from "./BrandMark";

interface TopBarProps {
  locale: Locale;
  messages: Messages;
  authStatus: AuthStatus;
  channel: YouTubeChannelProfile | null;
  syncStatus: SyncStatus;
  hasCachedVideos: boolean;
  searchSlot: ReactNode;
  onToggleLocale: () => void;
  onManualSync: () => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
  onClearLocalData: () => void;
}

function AvatarCircle({
  channel,
  sizeClass,
  iconClass,
}: {
  channel: YouTubeChannelProfile | null;
  sizeClass: string;
  iconClass: string;
}) {
  if (channel?.avatarUrl) {
    return (
      // Native img for trusted YouTube channel avatar (yt3.ggpht.com / yt3.googleusercontent.com)
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={channel.avatarUrl}
        alt=""
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover`}
      />
    );
  }
  return (
    <span
      className={`${sizeClass} flex items-center justify-center rounded-full bg-[var(--surface-hover)] text-[var(--muted)]`}
    >
      <User className={iconClass} aria-hidden="true" />
    </span>
  );
}

export function TopBar({
  locale,
  messages,
  authStatus,
  channel,
  syncStatus,
  hasCachedVideos,
  searchSlot,
  onToggleLocale,
  onManualSync,
  onSwitchAccount,
  onSignOut,
  onClearLocalData,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isSyncing = syncStatus === "syncing";
  const isSignedInOrExpired =
    authStatus === "authenticated" || authStatus === "expired";

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  const runAndClose = (action: () => void) => {
    setMenuOpen(false);
    action();
  };

  return (
    <header className="sticky top-0 z-20 flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2.5 bg-[var(--bg)]/95 px-5 py-3 backdrop-blur-xs sm:flex-nowrap sm:px-8">
      <div className="order-1 shrink-0">
        <div className="inline-flex items-center gap-2">
          <BrandMark size={22} />
          <span className="text-sm font-medium tracking-tight text-[var(--fg)]">
            {messages.appName}
          </span>
        </div>
      </div>

      <div className="order-3 w-full sm:order-2 sm:mx-auto sm:max-w-xl sm:flex-1">
        {searchSlot}
      </div>

      <div className="order-2 flex shrink-0 items-center gap-2 sm:order-3">
        {authStatus === "authenticated" && (
          <button
            type="button"
            onClick={onManualSync}
            disabled={isSyncing}
            title={isSyncing ? messages.syncingLabel : messages.syncNow}
            aria-label={isSyncing ? messages.syncingLabel : messages.syncNow}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)] disabled:opacity-70"
          >
            <RefreshCw
              className={`h-4 w-4 ${isSyncing ? "animate-spin text-[var(--accent)]" : ""}`}
              aria-hidden="true"
            />
          </button>
        )}

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={messages.accountMenuLabel}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title={channel?.name ?? messages.accountMenuLabel}
            className="flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-white/15 transition-opacity hover:opacity-90 focus:ring-2 focus:ring-white/30 focus:outline-none"
          >
            <AvatarCircle
              channel={channel}
              sizeClass="h-7 w-7"
              iconClass="h-3.5 w-3.5"
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-xl border border-white/[0.08] bg-[#1e1e21] shadow-lg"
            >
              {/* YouTube-style account header */}
              {isSignedInOrExpired && (
                <>
                  <div className="flex items-start gap-3 px-4 py-3.5">
                    <AvatarCircle
                      channel={channel}
                      sizeClass="h-9 w-9 shrink-0"
                      iconClass="h-4 w-4"
                    />
                    <div className="min-w-0 flex-1">
                      {channel?.name ? (
                        <p className="truncate text-sm font-medium text-[var(--fg)]">
                          {channel.name}
                        </p>
                      ) : null}
                      {channel?.handle ? (
                        <p className="truncate text-xs text-[var(--muted)]">
                          {channel.handle}
                        </p>
                      ) : null}
                      <a
                        href="https://myaccount.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setMenuOpen(false)}
                        className="mt-1.5 inline-block text-xs text-[#3ea6ff] hover:underline"
                      >
                        {messages.manageGoogleAccount}
                      </a>
                    </div>
                  </div>
                  <div className="border-t border-white/[0.08]" />
                </>
              )}

              {/* Account actions */}
              {isSignedInOrExpired && (
                <div className="py-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onSwitchAccount)}
                    className="flex w-full items-center gap-3.5 px-4 py-2.5 text-left text-[13px] text-[var(--fg)] hover:bg-white/[0.08]"
                  >
                    <ArrowLeftRight
                      className="h-4 w-4 shrink-0 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                    <span>{messages.switchAccount}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onSignOut)}
                    className="flex w-full items-center gap-3.5 px-4 py-2.5 text-left text-[13px] text-[var(--fg)] hover:bg-white/[0.08]"
                  >
                    <LogOut
                      className="h-4 w-4 shrink-0 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                    <span>{messages.signOut}</span>
                  </button>
                </div>
              )}

              <div className="border-t border-white/[0.08]" />

              {/* App preferences, cache & privacy */}
              <div className="py-1.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={onToggleLocale}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[13px] text-[var(--fg)] hover:bg-white/[0.08]"
                >
                  <span className="inline-flex items-center gap-3.5">
                    <Globe
                      className="h-4 w-4 shrink-0 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                    <span>{messages.languageLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs">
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
                  </span>
                </button>

                {hasCachedVideos && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onClearLocalData)}
                    className="flex w-full items-center gap-3.5 px-4 py-2.5 text-left text-[13px] text-[var(--fg)] hover:bg-white/[0.08]"
                  >
                    <Trash2
                      className="h-4 w-4 shrink-0 text-[var(--muted)]"
                      aria-hidden="true"
                    />
                    <span>{messages.clearLocalData}</span>
                  </button>
                )}

                <Link
                  href="/privacy"
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3.5 px-4 py-2.5 text-left text-[13px] text-[var(--fg)] hover:bg-white/[0.08]"
                >
                  <Shield
                    className="h-4 w-4 shrink-0 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                  <span>{messages.footer.privacyPolicy}</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
