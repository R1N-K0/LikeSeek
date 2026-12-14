"use client";

import { AlertCircle, Loader2, LogIn } from "lucide-react";
import { useLikedVideos } from "@/hooks/useLikedVideos";
import { useLocale } from "@/hooks/useLocale";
import { useVideoSearch } from "@/hooks/useVideoSearch";
import { Footer } from "./Footer";
import { SearchInput } from "./SearchInput";
import { TopBar } from "./TopBar";
import { VideoResultList } from "./VideoResultList";

export function LikeSeekApp() {
  const { locale, messages, toggleLocale } = useLocale();
  const {
    videos,
    authStatus,
    syncState,
    signIn: handleSignIn,
    signOut,
    sync,
    clearLocalData,
  } = useLikedVideos();
  const {
    query,
    setQuery,
    hasQuery,
    sort,
    setSort,
    results,
    totalCount,
    hasMore,
    showMore,
  } = useVideoSearch(videos);

  const handleClearLocalData = async () => {
    if (!window.confirm(messages.clearLocalDataConfirm)) return;
    await clearLocalData();
    setQuery("");
  };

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
        onToggleLocale={toggleLocale}
        onManualSync={sync}
        onSignOut={signOut}
        onClearLocalData={handleClearLocalData}
      />

      <main
        className={`mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 ${
          hasQuery ? "pt-1 pb-8" : "justify-center pb-16"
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
              totalCount={totalCount}
              sort={sort}
              onSortChange={setSort}
              hasMore={hasMore}
              onShowMore={showMore}
              locale={locale}
              messages={messages}
            />
          </div>
        )}
      </main>

      <Footer messages={messages} />
    </div>
  );
}
