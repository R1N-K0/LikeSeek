import type { VideoRecord } from "@/types/video";

/**
 * Bilingual (EN / JA) local search & text normalization.
 * TODO(opus-5.5): Implement full EN/JA normalization (NFKC, lowercase, Katakana->Hiragana,
 * full-width/half-width whitespace splitting) and fast local multi-keyword AND partial matching
 * across `title` and `channelTitle` (target ~100 ms).
 */

export function normalizeText(input: string): string {
  return input.normalize("NFKC").toLowerCase().trim();
}

export function searchVideos(
  videos: readonly VideoRecord[],
  query: string,
): VideoRecord[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const tokens = normalizeText(trimmed).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  return videos.filter((video) => {
    const haystack = normalizeText(`${video.title} ${video.channelTitle}`);
    return tokens.every((token) => haystack.includes(token));
  });
}
