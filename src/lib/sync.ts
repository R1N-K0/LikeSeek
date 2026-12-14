import type {
  LikedVideo,
  LikedVideosPageResponse,
  SyncErrorCode,
  SyncState,
  VideoRecord,
} from "@/types/video";
import {
  clearVideos,
  deleteStaleVideos,
  getAllVideos,
  getSyncMeta,
  getVideoCount,
  setSyncMeta,
  upsertVideos,
} from "./db";

export const FULL_SYNC_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
export const AUTO_SYNC_COOLDOWN_MS = 5 * 60 * 1000;
const FULL_SYNC_BASE_RANK = 1_000_000_000;
const MAX_PAGES_GUARD = 500;

export const INITIAL_SYNC_STATE: SyncState = {
  status: "idle",
  isInitialSync: false,
  fetchedCount: 0,
  lastSyncedAt: null,
  errorCode: null,
};

export class SyncError extends Error {
  readonly code: SyncErrorCode;

  constructor(code: SyncErrorCode, message?: string) {
    super(message ?? code);
    this.name = "SyncError";
    this.code = code;
  }
}

export type SyncMode = "incremental" | "full";

export interface SyncOptions {
  accountKey?: string | null;
  mode?: "auto" | SyncMode;
  /** When true, skips the sync if a sync succeeded within `AUTO_SYNC_COOLDOWN_MS`. */
  respectCooldown?: boolean;
  signal?: AbortSignal;
  onProgress?: (fetchedCount: number) => void;
  onPageSynced?: (pageIndex: number) => void;
  fetchPage?: (
    pageToken?: string,
    signal?: AbortSignal,
  ) => Promise<LikedVideosPageResponse>;
  now?: () => number;
}

export interface SyncResult {
  mode: SyncMode;
  fetchedCount: number;
  removedCount: number;
  aborted?: boolean;
  skipped?: boolean;
}

interface ProxyErrorPayload {
  error?: string;
}

function toSyncErrorCode(
  status: number,
  rawError?: string,
): SyncErrorCode {
  if (status === 401 || rawError === "AUTH_EXPIRED") return "AUTH_EXPIRED";
  if (status === 429 || rawError === "QUOTA_EXCEEDED") return "QUOTA_EXCEEDED";
  if (rawError === "NETWORK_ERROR") return "NETWORK_ERROR";
  return "UNKNOWN";
}

export async function fetchLikedVideosProxyPage(
  pageToken?: string,
  signal?: AbortSignal,
  fetchImpl: typeof fetch = fetch,
): Promise<LikedVideosPageResponse> {
  const url = pageToken
    ? `/api/youtube/liked?pageToken=${encodeURIComponent(pageToken)}`
    : "/api/youtube/liked";

  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "GET",
      cache: "no-store",
      credentials: "same-origin",
      signal,
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }
    throw new SyncError("NETWORK_ERROR", "Network error while syncing");
  }

  if (!response.ok) {
    let errorField: string | undefined;
    try {
      const body = (await response.json()) as ProxyErrorPayload;
      errorField = body.error;
    } catch {
      // Ignore unparseable error bodies
    }
    throw new SyncError(
      toSyncErrorCode(response.status, errorField),
      `Proxy returned ${response.status}`,
    );
  }

  const data = (await response.json()) as LikedVideosPageResponse;
  return {
    items: Array.isArray(data.items) ? data.items : [],
    nextPageToken:
      typeof data.nextPageToken === "string" && data.nextPageToken.length > 0
        ? data.nextPageToken
        : null,
  };
}

/**
 * Enforces single-account isolation in IndexedDB.
 * Wipes all local video data whenever a different Google account signs in.
 */
export async function reconcileAccount(
  accountKey: string,
): Promise<{ wiped: boolean }> {
  const meta = await getSyncMeta();
  if (meta.accountKey === accountKey) {
    return { wiped: false };
  }

  const hasLocalData =
    meta.accountKey !== null || (await getVideoCount()) > 0;
  if (hasLocalData) {
    await clearVideos();
  }
  await setSyncMeta({ accountKey, lastFullSyncAt: null, lastSyncedAt: null });
  return { wiped: hasLocalData };
}

let inFlightSync: Promise<SyncResult> | null = null;

export async function syncLikedVideos(
  options: SyncOptions = {},
): Promise<SyncResult> {
  if (inFlightSync) {
    return inFlightSync;
  }

  const run = executeSync(options);
  inFlightSync = run;
  try {
    return await run;
  } finally {
    inFlightSync = null;
  }
}

async function executeSync(options: SyncOptions): Promise<SyncResult> {
  const fetchPage = options.fetchPage ?? fetchLikedVideosProxyPage;
  const now = options.now ?? Date.now;
  const requestedMode = options.mode ?? "auto";
  const signal = options.signal;

  if (signal?.aborted) {
    return { mode: "incremental", fetchedCount: 0, removedCount: 0, aborted: true };
  }

  if (options.accountKey) {
    await reconcileAccount(options.accountKey);
  }

  if (signal?.aborted) {
    return { mode: "incremental", fetchedCount: 0, removedCount: 0, aborted: true };
  }

  const existing = await getAllVideos();
  const existingIds = new Set<string>();
  let maxExistingRank = 0;
  for (const record of existing) {
    existingIds.add(record.videoId);
    if (record.likedRank > maxExistingRank) {
      maxExistingRank = record.likedRank;
    }
  }

  const meta = await getSyncMeta();
  const isFullDue =
    meta.lastFullSyncAt === null ||
    now() - meta.lastFullSyncAt >= FULL_SYNC_INTERVAL_MS;

  if (
    options.respectCooldown &&
    existingIds.size > 0 &&
    !isFullDue &&
    meta.lastSyncedAt !== null &&
    meta.lastSyncedAt !== undefined &&
    now() - meta.lastSyncedAt < AUTO_SYNC_COOLDOWN_MS
  ) {
    return {
      mode: "incremental",
      fetchedCount: 0,
      removedCount: 0,
      skipped: true,
    };
  }

  const mode: SyncMode =
    requestedMode === "full" ||
    (requestedMode === "auto" && (existingIds.size === 0 || isFullDue))
      ? "full"
      : "incremental";

  if (mode === "full") {
    return runFullSync({
      accountKey: options.accountKey ?? meta.accountKey,
      maxExistingRank,
      fetchPage,
      now,
      signal,
      onProgress: options.onProgress,
      onPageSynced: options.onPageSynced,
    });
  }

  return runIncrementalSync({
    existingIds,
    maxExistingRank,
    fetchPage,
    now,
    signal,
    onProgress: options.onProgress,
    onPageSynced: options.onPageSynced,
  });
}

async function runFullSync(params: {
  accountKey: string | null;
  maxExistingRank: number;
  fetchPage: (
    pageToken?: string,
    signal?: AbortSignal,
  ) => Promise<LikedVideosPageResponse>;
  now: () => number;
  signal?: AbortSignal;
  onProgress?: (fetchedCount: number) => void;
  onPageSynced?: (pageIndex: number) => void;
}): Promise<SyncResult> {
  const passStartedAt = params.now();
  const baseRank = Math.max(
    FULL_SYNC_BASE_RANK,
    params.maxExistingRank + 1_000_000,
  );
  const seenVideoIds = new Set<string>();
  const seenPageTokens = new Set<string>();

  let pageToken: string | undefined;
  let fetchedCount = 0;

  for (let pageIndex = 0; pageIndex < MAX_PAGES_GUARD; pageIndex++) {
    if (params.signal?.aborted) {
      return { mode: "full", fetchedCount, removedCount: 0, aborted: true };
    }

    let page: LikedVideosPageResponse;
    try {
      page = await params.fetchPage(pageToken, params.signal);
    } catch (error) {
      if (params.signal?.aborted) {
        return { mode: "full", fetchedCount, removedCount: 0, aborted: true };
      }
      throw error;
    }

    // Never write to IndexedDB if sign-out / clearLocalData aborted sync mid-flight.
    if (params.signal?.aborted) {
      return { mode: "full", fetchedCount, removedCount: 0, aborted: true };
    }

    const records: VideoRecord[] = [];
    for (const item of page.items) {
      if (seenVideoIds.has(item.videoId)) continue;
      seenVideoIds.add(item.videoId);
      records.push({
        ...item,
        likedRank: baseRank - fetchedCount,
        lastSeenAt: passStartedAt,
      });
      fetchedCount += 1;
    }

    if (records.length > 0) {
      await upsertVideos(records);
      params.onProgress?.(fetchedCount);
      params.onPageSynced?.(pageIndex);
    }

    if (!page.nextPageToken || seenPageTokens.has(page.nextPageToken)) {
      break;
    }
    seenPageTokens.add(page.nextPageToken);
    pageToken = page.nextPageToken;
  }

  if (params.signal?.aborted) {
    return { mode: "full", fetchedCount, removedCount: 0, aborted: true };
  }

  // Sweep stale records ONLY after the entire full pass completed without error.
  const completedAt = params.now();
  const removedCount = await deleteStaleVideos(passStartedAt);
  await setSyncMeta({
    ...(params.accountKey ? { accountKey: params.accountKey } : {}),
    lastFullSyncAt: completedAt,
    lastSyncedAt: completedAt,
  });

  return { mode: "full", fetchedCount, removedCount };
}

async function runIncrementalSync(params: {
  existingIds: Set<string>;
  maxExistingRank: number;
  fetchPage: (
    pageToken?: string,
    signal?: AbortSignal,
  ) => Promise<LikedVideosPageResponse>;
  now: () => number;
  signal?: AbortSignal;
  onProgress?: (fetchedCount: number) => void;
  onPageSynced?: (pageIndex: number) => void;
}): Promise<SyncResult> {
  const passStartedAt = params.now();
  const seenVideoIds = new Set<string>();
  const seenPageTokens = new Set<string>();
  const collected: LikedVideo[] = [];

  let pageToken: string | undefined;

  for (let pageIndex = 0; pageIndex < MAX_PAGES_GUARD; pageIndex++) {
    if (params.signal?.aborted) {
      return {
        mode: "incremental",
        fetchedCount: collected.length,
        removedCount: 0,
        aborted: true,
      };
    }

    let page: LikedVideosPageResponse;
    try {
      page = await params.fetchPage(pageToken, params.signal);
    } catch (error) {
      if (params.signal?.aborted) {
        return {
          mode: "incremental",
          fetchedCount: collected.length,
          removedCount: 0,
          aborted: true,
        };
      }
      throw error;
    }

    let pageHasNewVideo = false;
    for (const item of page.items) {
      if (!params.existingIds.has(item.videoId)) {
        pageHasNewVideo = true;
      }
      if (seenVideoIds.has(item.videoId)) continue;
      seenVideoIds.add(item.videoId);
      collected.push(item);
    }

    params.onProgress?.(collected.length);

    // Stop once a non-empty page contains only already-cached videos.
    const reachedCachedOnlyPage =
      page.items.length > 0 && !pageHasNewVideo;
    if (
      reachedCachedOnlyPage ||
      !page.nextPageToken ||
      seenPageTokens.has(page.nextPageToken)
    ) {
      break;
    }

    seenPageTokens.add(page.nextPageToken);
    pageToken = page.nextPageToken;
  }

  if (params.signal?.aborted) {
    return {
      mode: "incremental",
      fetchedCount: collected.length,
      removedCount: 0,
      aborted: true,
    };
  }

  if (collected.length > 0) {
    const total = collected.length;
    const records: VideoRecord[] = collected.map((item, index) => ({
      ...item,
      likedRank: params.maxExistingRank + total - index,
      lastSeenAt: passStartedAt,
    }));
    await upsertVideos(records);
    params.onPageSynced?.(0);
  }

  await setSyncMeta({ lastSyncedAt: params.now() });

  return {
    mode: "incremental",
    fetchedCount: collected.length,
    removedCount: 0,
  };
}
