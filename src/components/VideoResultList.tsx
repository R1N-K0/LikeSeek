"use client";

import type { Locale, VideoRecord } from "@/types/video";
import {
  formatDuration,
  formatPublishedDate,
  type Messages,
} from "@/lib/i18n";

interface VideoResultListProps {
  videos: readonly VideoRecord[];
  locale: Locale;
  messages: Messages;
}

export function VideoResultList({
  videos,
  locale,
  messages,
}: VideoResultListProps) {
  if (videos.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-[var(--muted)]">
        {messages.noResults}
      </p>
    );
  }

  return (
    <section aria-label={messages.resultCount(videos.length)}>
      <p className="mb-2 text-xs text-[var(--muted)]">
        {messages.resultCount(videos.length)}
      </p>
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
                className="flex gap-3 py-2.5 hover:bg-[var(--surface)] -mx-2 px-2 rounded-lg"
              >
                <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-md bg-[var(--surface)] sm:w-36">
                  {video.thumbnailUrl ? (
                    // Native lazy-loaded img keeps bundle light and supports arbitrary YouTube thumbnail URLs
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
    </section>
  );
}
