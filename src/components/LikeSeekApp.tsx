"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { useLikedVideos } from "@/hooks/useLikedVideos";
import { useLocale } from "@/hooks/useLocale";
import { useVideoSearch } from "@/hooks/useVideoSearch";
import { Footer } from "./Footer";
import { LandingHome } from "./LandingHome";
import { SearchInput } from "./SearchInput";
import { TopBar } from "./TopBar";
import { VideoResultList } from "./VideoResultList";

const THUMBS_UP_PATH =
  "M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z";

export function LikeSeekApp() {
  const { locale, messages, toggleLocale } = useLocale();
  const {
    videos,
    authStatus,
    channel,
    syncState,
    signIn: handleSignIn,
    switchAccount,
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

  if (authStatus === "loading" && videos.length === 0) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2
          className="h-5 w-5 animate-spin text-[var(--muted)]"
          aria-label={messages.syncingLabel}
        />
      </div>
    );
  }

  if (authStatus === "unauthenticated" && videos.length === 0) {
    return (
      <LandingHome
        locale={locale}
        messages={messages}
        onSignIn={handleSignIn}
        onToggleLocale={toggleLocale}
      />
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip">
      {/* Subtle oversized ThumbsUp watermark in the right margin on large desktop screens */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden select-none lg:block"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="absolute -right-24 top-1/2 -mt-[260px] h-[520px] w-[520px] -rotate-11"
        >
          <defs>
            <linearGradient
              id="likeseek-search-thumb-stroke"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.22" />
              <stop offset="50%" stopColor="#7f1d1d" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient
              id="likeseek-search-thumb-fill"
              x1="15%"
              y1="0%"
              x2="85%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#7f1d1d" stopOpacity="0.07" />
              <stop offset="65%" stopColor="#450a0a" stopOpacity="0.03" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d={THUMBS_UP_PATH}
            fill="url(#likeseek-search-thumb-fill)"
            stroke="url(#likeseek-search-thumb-stroke)"
            strokeWidth="0.42"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <TopBar
        messages={messages}
        authStatus={authStatus}
        channel={channel}
        syncStatus={syncState.status}
        hasCachedVideos={videos.length > 0}
        searchSlot={
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={messages.searchPlaceholder}
            clearLabel={messages.searchClearLabel}
          />
        }
        onToggleLocale={toggleLocale}
        onManualSync={sync}
        onSwitchAccount={switchAccount}
        onSignOut={signOut}
        onClearLocalData={handleClearLocalData}
      />

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-2 pb-8">
        {/* Status banners: non-blocking, cached search stays usable */}
        {authStatus === "expired" && (
          <div
            role="status"
            className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--muted)]"
          >
            <span className="flex items-center gap-2">
              <AlertCircle
                className="h-4 w-4 shrink-0 text-[var(--accent)]"
                aria-hidden="true"
              />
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
            className="mb-3 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--muted)]"
          >
            <AlertCircle
              className="h-4 w-4 shrink-0 text-[var(--accent)]"
              aria-hidden="true"
            />
            <span>{messages.syncErrors[syncState.errorCode]}</span>
          </div>
        )}

        <VideoResultList
          videos={results}
          totalCount={totalCount}
          hasQuery={hasQuery}
          isSyncing={syncState.status === "syncing"}
          isInitialLoading={
            syncState.status === "syncing" && videos.length === 0
          }
          sort={sort}
          onSortChange={setSort}
          hasMore={hasMore}
          onShowMore={showMore}
          locale={locale}
          messages={messages}
        />
      </main>

      <div className="relative z-10">
        <Footer messages={messages} />
      </div>
    </div>
  );
}
