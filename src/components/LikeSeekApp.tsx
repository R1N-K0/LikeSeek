"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, LogIn } from "lucide-react";
import type {
  AuthStatus,
  Locale,
  SyncState,
  VideoRecord,
} from "@/types/video";
import { clearVideos, getAllVideos } from "@/lib/db";
import {
  MESSAGES,
  resolveInitialLocale,
  setStoredLocale,
  subscribeLocale,
} from "@/lib/i18n";
import { searchVideos } from "@/lib/search";
import { INITIAL_SYNC_STATE, syncLikedVideos } from "@/lib/sync";
import { SearchInput } from "./SearchInput";
import { TopBar } from "./TopBar";
import { VideoResultList } from "./VideoResultList";

const getServerLocale = (): Locale => "en";

export function LikeSeekApp() {
  const router = useRouter();
  const locale = useSyncExternalStore(
    subscribeLocale,
    resolveInitialLocale,
    getServerLocale,
  );
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("unauthenticated");
  const [syncState, setSyncState] = useState<SyncState>(INITIAL_SYNC_STATE);

  const messages = MESSAGES[locale];
  const hasQuery = query.trim().length > 0;

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    let active = true;
    getAllVideos()
      .then((cached) => {
        if (active) setVideos(cached);
      })
      .catch(() => {
        // Keep empty state gracefully if IndexedDB is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const results = useMemo(() => {
    if (!hasQuery) return [];
    return searchVideos(videos, query);
  }, [hasQuery, videos, query]);

  const handleToggleLocale = useCallback(() => {
    const next: Locale = locale === "en" ? "ja" : "en";
    setStoredLocale(next);
  }, [locale]);

  const handleSignIn = useCallback(() => {
    // TODO(opus-5.5): Wire to Auth.js Google OAuth sign-in (`signIn("google")`) in Phase 2
    router.push("/api/auth/signin");
  }, [router]);

  const handleSignOut = useCallback(() => {
    // TODO(opus-5.5): Wire to Auth.js sign-out (`signOut()`) in Phase 2
    setAuthStatus("unauthenticated");
    router.push("/api/auth/signout");
  }, [router]);

  const handleManualSync = useCallback(async () => {
    setSyncState((prev) => ({
      ...prev,
      status: "syncing",
      isInitialSync: videos.length === 0,
      fetchedCount: 0,
      errorCode: null,
    }));

    try {
      const { fetchedCount } = await syncLikedVideos({
        onProgress: (count) => {
          setSyncState((prev) => ({ ...prev, fetchedCount: count }));
        },
      });
      const updated = await getAllVideos();
      setVideos(updated);
      setSyncState({
        status: "idle",
        isInitialSync: false,
        fetchedCount,
        lastSyncedAt: Date.now(),
        errorCode: null,
      });
    } catch {
      setSyncState((prev) => ({
        ...prev,
        status: "error",
        isInitialSync: false,
        errorCode: "UNKNOWN",
      }));
    }
  }, [videos.length]);

  const handleClearLocalData = useCallback(async () => {
    if (!window.confirm(messages.clearLocalDataConfirm)) return;
    await clearVideos();
    setVideos([]);
    setQuery("");
  }, [messages.clearLocalDataConfirm]);

  const showUnauthenticatedPrompt =
    authStatus === "unauthenticated" && videos.length === 0;

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar
        showBrand={hasQuery}
        locale={locale}
        messages={messages}
        authStatus={authStatus}
        syncStatus={syncState.status}
        cachedCount={videos.length}
        onToggleLocale={handleToggleLocale}
        onManualSync={handleManualSync}
        onSignOut={handleSignOut}
        onClearLocalData={handleClearLocalData}
      />

      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 ${
          hasQuery ? "pt-1 pb-8" : "justify-center pb-20"
        }`}
      >
        {!hasQuery && (
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              {messages.appName}
            </h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {messages.tagline}
            </p>
          </div>
        )}

        <div
          className={
            hasQuery
              ? "sticky top-0 z-10 bg-[var(--bg)] pt-1 pb-3"
              : "w-full"
          }
        >
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={messages.searchPlaceholder}
            clearLabel={messages.searchClearLabel}
          />
        </div>

        {/* Status banners: non-blocking, cached search stays usable */}
        {authStatus === "expired" && (
          <div
            role="status"
            className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)]"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {messages.authExpiredMessage}
            </span>
            <button
              type="button"
              onClick={handleSignIn}
              className="shrink-0 font-medium text-[var(--fg)] underline underline-offset-2"
            >
              {messages.reauthenticate}
            </button>
          </div>
        )}

        {syncState.status === "error" && syncState.errorCode && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--muted)]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{messages.syncErrors[syncState.errorCode]}</span>
          </div>
        )}

        {syncState.status === "syncing" && syncState.isInitialSync && (
          <div
            role="status"
            className="mt-4 flex items-center justify-center gap-2 text-xs text-[var(--muted)]"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>{messages.initialSyncing(syncState.fetchedCount)}</span>
          </div>
        )}

        {/* Initial empty query view: NEVER display a video list */}
        {!hasQuery && (
          <div className="mt-4 flex flex-col items-center gap-4 text-center">
            {showUnauthenticatedPrompt ? (
              <>
                <p className="text-xs text-[var(--muted)]">
                  {messages.signInPrompt}
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--fg)] px-4 py-2 text-sm font-medium text-[var(--bg)] hover:opacity-90"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  {messages.signInWithGoogle}
                </button>
              </>
            ) : (
              <p className="text-xs text-[var(--muted)]">
                {messages.searchHint}
              </p>
            )}
          </div>
        )}

        {/* Search results view */}
        {hasQuery && (
          <div className="mt-2">
            <VideoResultList
              videos={results}
              locale={locale}
              messages={messages}
            />
          </div>
        )}
      </main>
    </div>
  );
}
