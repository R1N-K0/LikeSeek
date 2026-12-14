import type { SyncState } from "@/types/video";

/**
 * Synchronization coordinator (initial, background, and manual sync).
 * TODO(opus-5.5): Implement paginated fetching via `/api/youtube/liked`,
 * incremental IndexedDB upserts via `upsertVideos`, graceful error handling
 * preserving cached videos, and deduplicated in-flight sync protection.
 */

export const INITIAL_SYNC_STATE: SyncState = {
  status: "idle",
  isInitialSync: false,
  fetchedCount: 0,
  lastSyncedAt: null,
  errorCode: null,
};

export interface SyncCallbacks {
  onProgress?: (fetchedCount: number) => void;
}

export async function syncLikedVideos(
  _callbacks?: SyncCallbacks,
): Promise<{ fetchedCount: number }> {
  void _callbacks;
  return { fetchedCount: 0 };
}
