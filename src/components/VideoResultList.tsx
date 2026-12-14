"use client";

import { memo, useEffect, useRef, useState } from "react";
import { ArrowUpDown, Check, Loader2 } from "lucide-react";
import type { Locale, SortOrder, VideoRecord } from "@/types/video";
import {
  formatDuration,
  formatPublishedDate,
  type Messages,
} from "@/lib/i18n";

const SORT_ORDERS: readonly SortOrder[] = [
  "default",
  "publishedDesc",
  "publishedAsc",
];

const SKELETON_ROWS = [0, 1, 2, 3, 4, 5, 6, 7];

interface VideoRowProps {
  video: VideoRecord;
  locale: Locale;
  openOnYouTube: (title: string) => string;
}

const VideoRow = memo(function VideoRow({
  video,
  locale,
  openOnYouTube,
}: VideoRowProps) {
  const duration = formatDuration(video.duration);
  const published = formatPublishedDate(video.publishedAt, locale);

  return (
    <li className="[content-visibility:auto] [contain-intrinsic-size:auto_84px]">
      <a
        href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={openOnYouTube(video.title)}
        className="-mx-2 flex gap-3 rounded-xl px-2 py-2.5 hover:bg-[var(--surface)]"
      >
        <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-[var(--surface)] sm:w-36">
          {video.thumbnailUrl ? (
            // Native lazy-loaded img avoids Vercel image-optimization overhead
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={video.thumbnailUrl}
              alt=""
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : null}
          {duration ? (
            <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1 py-0.5 text-[11px] leading-none font-medium text-white tabular-nums">
              {duration}
            </span>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
          <h2 className="line-clamp-2 text-sm leading-snug font-medium text-[var(--fg)]">
            {video.title}
          </h2>
          <p className="truncate text-xs text-[var(--muted)]">
            <span>{video.channelTitle}</span>
            {published ? (
              <>
                <span aria-hidden="true"> · </span>
                <span>{published}</span>
              </>
            ) : null}
          </p>
        </div>
      </a>
    </li>
  );
});

interface VideoResultListProps {
  videos: readonly VideoRecord[];
  /** Total number of matches (may exceed `videos.length` when incrementally revealed). */
  totalCount: number;
  hasQuery: boolean;
  isSyncing: boolean;
  isInitialLoading: boolean;
  sort: SortOrder;
  onSortChange: (sort: SortOrder) => void;
  hasMore: boolean;
  onShowMore: () => void;
  locale: Locale;
  messages: Messages;
}

export function VideoResultList({
  videos,
  totalCount,
  hasQuery,
  isSyncing,
  isInitialLoading,
  sort,
  onSortChange,
  hasMore,
  onShowMore,
  locale,
  messages,
}: VideoResultListProps) {
  const [sortOpen, setSortOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sortOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        sortMenuRef.current &&
        !sortMenuRef.current.contains(event.target as Node)
      ) {
        setSortOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSortOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sortOpen]);

  useEffect(() => {
    if (!hasMore) return;
    const target = sentinelRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onShowMore();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, onShowMore, videos.length]);

  if (isInitialLoading && totalCount === 0) {
    return (
      <div
        role="status"
        aria-label={messages.syncingLabel}
        className="divide-y divide-[var(--border)]"
      >
        {SKELETON_ROWS.map((row) => (
          <div key={row} className="flex gap-3 py-2.5">
            <div className="aspect-video w-32 shrink-0 rounded-lg bg-[var(--surface)] sm:w-36" />
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
              <div className="h-3.5 w-4/5 rounded bg-[var(--surface)]" />
              <div className="h-3 w-2/5 rounded bg-[var(--surface)]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (totalCount === 0) {
    if (!hasQuery) return null;
    if (isSyncing) {
      return (
        <div
          role="status"
          aria-label={messages.syncingLabel}
          className="flex justify-center py-12"
        >
          <Loader2 className="h-5 w-5 animate-spin text-[var(--muted)]" />
        </div>
      );
    }
    return (
      <p className="py-12 text-center text-sm text-[var(--muted)]">
        {messages.noResults}
      </p>
    );
  }

  return (
    <section aria-label={messages.resultCount(totalCount)}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs text-[var(--muted)]">
          {messages.resultCount(totalCount)}
        </p>

        <div ref={sortMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setSortOpen((prev) => !prev)}
            aria-label={`${messages.sortLabel}: ${messages.sortOptions[sort]}`}
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            title={`${messages.sortLabel}: ${messages.sortOptions[sort]}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {sortOpen && (
            <div
              role="menu"
              aria-label={messages.sortLabel}
              className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5 shadow-sm"
            >
              {SORT_ORDERS.map((order) => {
                const active = order === sort;
                return (
                  <button
                    key={order}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      onSortChange(order);
                      setSortOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--fg)] hover:bg-[var(--surface)]"
                  >
                    <span>{messages.sortOptions[order]}</span>
                    {active ? (
                      <Check
                        className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ul className="divide-y divide-[var(--border)]">
        {videos.map((video) => (
          <VideoRow
            key={video.videoId}
            video={video}
            locale={locale}
            openOnYouTube={messages.openOnYouTube}
          />
        ))}
      </ul>

      {hasMore && (
        <div
          ref={sentinelRef}
          role="status"
          aria-label={messages.syncingLabel}
          className="flex justify-center py-6"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[var(--muted)]" />
        </div>
      )}
    </section>
  );
}
