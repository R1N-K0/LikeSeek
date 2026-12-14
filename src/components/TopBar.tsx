"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  Globe,
  LogOut,
  RefreshCw,
  Settings,
  Trash2,
} from "lucide-react";
import type { AuthStatus, SyncStatus } from "@/types/video";
import type { Messages } from "@/lib/i18n";
import { BrandMark } from "./BrandMark";

interface TopBarProps {
  messages: Messages;
  authStatus: AuthStatus;
  syncStatus: SyncStatus;
  hasCachedVideos: boolean;
  searchSlot: ReactNode;
  onToggleLocale: () => void;
  onManualSync: () => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
  onClearLocalData: () => void;
}

export function TopBar({
  messages,
  authStatus,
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

      <div className="order-2 flex shrink-0 items-center gap-1 sm:order-3">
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
            aria-label={messages.settingsLabel}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            title={messages.settingsLabel}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-30 mt-1.5 w-52 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-sm shadow-sm"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => runAndClose(onToggleLocale)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--surface)]"
              >
                <Globe
                  className="h-3.5 w-3.5 text-[var(--muted)]"
                  aria-hidden="true"
                />
                <span>{messages.languageSwitchItem}</span>
              </button>

              {isSignedInOrExpired && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onSwitchAccount)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--surface)]"
                >
                  <ArrowLeftRight
                    className="h-3.5 w-3.5 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                  <span>{messages.switchAccount}</span>
                </button>
              )}

              {hasCachedVideos && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(onClearLocalData)}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--surface)]"
                >
                  <Trash2
                    className="h-3.5 w-3.5 text-[var(--muted)]"
                    aria-hidden="true"
                  />
                  <span>{messages.clearLocalData}</span>
                </button>
              )}

              {isSignedInOrExpired && (
                <>
                  <div className="my-1 border-t border-[var(--border)]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(onSignOut)}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{messages.signOut}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
