"use client";

import { LogOut, RefreshCw, Trash2 } from "lucide-react";
import type { AuthStatus, Locale, SyncStatus } from "@/types/video";
import type { Messages } from "@/lib/i18n";

interface TopBarProps {
  showBrand: boolean;
  locale: Locale;
  messages: Messages;
  authStatus: AuthStatus;
  syncStatus: SyncStatus;
  cachedCount: number;
  onToggleLocale: () => void;
  onManualSync: () => void;
  onSignOut: () => void;
  onClearLocalData: () => void;
}

export function TopBar({
  showBrand,
  locale,
  messages,
  authStatus,
  syncStatus,
  cachedCount,
  onToggleLocale,
  onManualSync,
  onSignOut,
  onClearLocalData,
}: TopBarProps) {
  const isSyncing = syncStatus === "syncing";

  return (
    <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-3">
      <div className="min-w-0">
        {showBrand ? (
          <span className="text-sm font-semibold tracking-tight">
            {messages.appName}
          </span>
        ) : (
          <span className="text-xs text-[var(--muted)]">
            {cachedCount > 0 ? messages.cachedCount(cachedCount) : ""}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
        {authStatus === "authenticated" && (
          <button
            type="button"
            onClick={onManualSync}
            disabled={isSyncing}
            title={messages.syncNow}
            aria-label={messages.syncNow}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 hover:bg-[var(--surface)] hover:text-[var(--fg)] disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">
              {isSyncing ? messages.syncing : messages.syncNow}
            </span>
          </button>
        )}

        {cachedCount > 0 && (
          <button
            type="button"
            onClick={onClearLocalData}
            title={messages.clearLocalData}
            aria-label={messages.clearLocalData}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 hover:bg-[var(--surface)] hover:text-[var(--fg)]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{messages.clearLocalData}</span>
          </button>
        )}

        {authStatus === "authenticated" && (
          <button
            type="button"
            onClick={onSignOut}
            title={messages.signOut}
            aria-label={messages.signOut}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 hover:bg-[var(--surface)] hover:text-[var(--fg)]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{messages.signOut}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLocale}
          aria-label={messages.languageToggleLabel}
          className="rounded-md border border-[var(--border)] px-2 py-1 font-medium text-[var(--fg)] hover:bg-[var(--surface)]"
        >
          {locale === "en" ? "日本語" : "EN"}
        </button>
      </div>
    </header>
  );
}
