export type Locale = "en" | "ja";

export interface VideoRecord {
  videoId: string;
  title: string;
  channelId: string;
  channelTitle: string;
  thumbnailUrl: string;
  publishedAt: string;
  /** Raw ISO 8601 duration from YouTube contentDetails.duration (e.g. "PT12M34S") */
  duration?: string;
}

export type AuthStatus =
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "expired";

export type SyncStatus = "idle" | "syncing" | "error";

export type SyncErrorCode =
  | "AUTH_EXPIRED"
  | "QUOTA_EXCEEDED"
  | "NETWORK_ERROR"
  | "UNKNOWN";

export interface SyncState {
  status: SyncStatus;
  /** True only when syncing with zero cached videos */
  isInitialSync: boolean;
  /** Number of videos retrieved in the current sync pass */
  fetchedCount: number;
  /** Epoch ms of the last completed sync (never displayed as video like date) */
  lastSyncedAt: number | null;
  errorCode: SyncErrorCode | null;
}

/** Contract returned by GET /api/youtube/liked */
export interface LikedVideosPageResponse {
  items: VideoRecord[];
  nextPageToken: string | null;
}
