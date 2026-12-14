import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { SortOrder, VideoRecord } from "@/types/video";
import { prewarmSearchCache, searchVideos, sortVideos } from "@/lib/search";

export const RESULTS_PAGE_SIZE = 50;

export interface VideoSearchState {
  query: string;
  setQuery: (query: string) => void;
  /** True when the trimmed query is non-empty. */
  hasQuery: boolean;
  sort: SortOrder;
  setSort: (sort: SortOrder) => void;
  /** Visible slice of sorted matches (first 50, +50 as user scrolls). */
  results: readonly VideoRecord[];
  /** Total number of matches. */
  totalCount: number;
  hasMore: boolean;
  showMore: () => void;
}

const SORT_STORAGE_KEY = "likeseek.sort";
const SORT_CHANGE_EVENT = "likeseek:sort-change";
const SORT_ORDERS: readonly SortOrder[] = [
  "default",
  "publishedDesc",
  "publishedAsc",
];

function readSort(): SortOrder {
  try {
    const value = window.localStorage.getItem(SORT_STORAGE_KEY);
    return SORT_ORDERS.find((order) => order === value) ?? "default";
  } catch {
    return "default";
  }
}

function writeSort(sort: SortOrder): void {
  try {
    window.localStorage.setItem(SORT_STORAGE_KEY, sort);
  } catch {
    // Ignore storage quota or private mode restrictions
  }
  window.dispatchEvent(new Event(SORT_CHANGE_EVENT));
}

function subscribeSort(listener: () => void): () => void {
  window.addEventListener(SORT_CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(SORT_CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

const getServerSort = (): SortOrder => "default";

/** Local search query, persisted sort order, and incremental paging. */
export function useVideoSearch(
  videos: readonly VideoRecord[],
): VideoSearchState {
  const [query, setQuery] = useState("");
  const sort = useSyncExternalStore(subscribeSort, readSort, getServerSort);
  const hasQuery = query.trim().length > 0;

  // Pre-warm normalized haystacks during idle time so even the first keystroke is instant.
  useEffect(() => {
    if (videos.length === 0) return;
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(() => prewarmSearchCache(videos));
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => prewarmSearchCache(videos), 0);
    return () => window.clearTimeout(timer);
  }, [videos]);

  // Sort once per [videos, sort] change; searchVideos preserves input order so typing never re-sorts.
  const sortedVideos = useMemo(
    () => sortVideos(videos, sort),
    [videos, sort],
  );

  const matches = useMemo(
    () => (hasQuery ? searchVideos(sortedVideos, query) : sortedVideos),
    [hasQuery, sortedVideos, query],
  );

  // Visible count resets to one page whenever the trimmed query or sort changes.
  const resetKey = `${sort}\u0000${query.trim()}`;
  const [paging, setPaging] = useState({
    key: resetKey,
    count: RESULTS_PAGE_SIZE,
  });
  const visibleCount =
    paging.key === resetKey ? paging.count : RESULTS_PAGE_SIZE;

  const showMore = useCallback(() => {
    setPaging({ key: resetKey, count: visibleCount + RESULTS_PAGE_SIZE });
  }, [resetKey, visibleCount]);

  const results = useMemo(
    () => matches.slice(0, visibleCount),
    [matches, visibleCount],
  );

  return {
    query,
    setQuery,
    hasQuery,
    sort,
    setSort: writeSort,
    results,
    totalCount: matches.length,
    hasMore: matches.length > visibleCount,
    showMore,
  };
}
