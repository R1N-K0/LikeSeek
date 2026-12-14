"use client";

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

interface VideoResultListProps {
  videos: readonly VideoRecord[];
  /** Total number of matches (may exceed `videos.length` when paged). */
  totalCount: number;
  hasQuery: boolean;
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
  isInitialLoading,
  sort,
  onSortChange,
  hasMore,
  onShowMore,
  locale,
  messages,
}: VideoResultListProps) {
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
        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortOrder)}
          aria-label={messages.sortLabel}
          className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)] focus:border-[var(--accent)] focus:text-[var(--fg)] focus:outline-none"
        >
          {SORT_ORDERS.map((order) => (
            <option key={order} value={order}>
              {messages.sortOptions[order]}
            </option>
          ))}
        </select>
      </div>

      <ul className="divide-y divide-[var(--border)]">
        {videos.map((video) => {
          const duration = formatDuration(video.duration);
          const published = formatPublishedDate(video.publishedAt, locale);

          return (
            <li key={video.videoId}>
              <a
                href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.videoId)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={messages.openOnYouTube(video.title)}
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
        })}
      </ul>

      {hasMore && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onShowMore}
            className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-5 py-2 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface)]"
          >
            {messages.showMore}
          </button>
        </div>
      )}
    </section>
  );
}
