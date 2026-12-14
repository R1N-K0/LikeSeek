import type { SortOrder, VideoRecord } from "@/types/video";

interface CachedHaystack {
  title: string;
  channelTitle: string;
  haystack: string;
}

const haystackCache = new WeakMap<VideoRecord, CachedHaystack>();

/**
 * Folds full-width Katakana (ァ–ヶ, U+30A1–U+30F6) to Hiragana (ぁ–ゖ, U+3041–U+3096).
 * Applied after NFKC so half-width Katakana and decomposed dakuten are already unified.
 */
function foldKatakanaToHiragana(input: string): string {
  let out = "";
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code >= 0x30a1 && code <= 0x30f6) {
      out += String.fromCharCode(code - 0x60);
    } else {
      out += input[i];
    }
  }
  return out;
}

/**
 * Normalizes English and Japanese text identically for indexing and querying:
 * 1. Unicode NFKC (full-width/half-width ASCII, symbols, half-width Katakana)
 * 2. Lowercase folding
 * 3. Katakana -> Hiragana folding
 */
export function normalizeText(input: string): string {
  return foldKatakanaToHiragana(input.normalize("NFKC").toLowerCase()).trim();
}

function getNormalizedHaystack(video: VideoRecord): string {
  const cached = haystackCache.get(video);
  if (
    cached &&
    cached.title === video.title &&
    cached.channelTitle === video.channelTitle
  ) {
    return cached.haystack;
  }

  const haystack = normalizeText(`${video.title} ${video.channelTitle}`);
  haystackCache.set(video, {
    title: video.title,
    channelTitle: video.channelTitle,
    haystack,
  });
  return haystack;
}

/**
 * Local EN/JA multi-keyword AND substring search across `title` and `channelTitle`.
 * Uses pre-normalized cached haystacks and plain `.includes()` (zero RegExp / zero ReDoS).
 */
export function searchVideos(
  videos: readonly VideoRecord[],
  query: string,
): VideoRecord[] {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return [];

  const tokens = normalizedQuery.split(/[\s\u3000]+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const matched: VideoRecord[] = [];
  for (let i = 0; i < videos.length; i++) {
    const video = videos[i];
    if (!video) continue;
    const haystack = getNormalizedHaystack(video);

    let allMatch = true;
    for (let j = 0; j < tokens.length; j++) {
      const token = tokens[j];
      if (token && !haystack.includes(token)) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      matched.push(video);
    }
  }
  return matched;
}

/** Returns a new array sorted by the given order (input is not mutated). */
export function sortVideos(
  videos: readonly VideoRecord[],
  order: SortOrder,
): VideoRecord[] {
  const sorted = [...videos];
  switch (order) {
    case "publishedDesc":
      return sorted.sort((a, b) => compareDate(b.publishedAt, a.publishedAt));
    case "publishedAsc":
      return sorted.sort((a, b) => compareDate(a.publishedAt, b.publishedAt));
    default:
      return sorted.sort((a, b) => b.likedRank - a.likedRank);
  }
}

function compareDate(a: string, b: string): number {
  return (Date.parse(a) || 0) - (Date.parse(b) || 0);
}
