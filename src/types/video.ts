export type Locale = "en" | "ja";

/** Public YouTube channel identity shown in the account menu (no email or raw Google ID). */
export interface YouTubeChannelProfile {
  name: string;
  handle?: string;
  /** `https://yt3.ggpht.com/...` or `https://yt3.googleusercontent.com/...` only; "" if absent */
  avatarUrl: string;
}

/** Video metadata as mapped from the YouTube API (server -> client payload). */
export interface LikedVideo {
  videoId: string;
  title: string;
  channelId: string;
  channelTitle: string;
  /** `https://i.ytimg.com/...` only; empty string when missing or not allowed */
  thumbnailUrl: string;
  /** Video publication date (ISO 8601). Never the date the user liked it. */
  publishedAt: string;
  /** Raw ISO 8601 duration from YouTube contentDetails.duration (e.g. "PT12M34S") */
  duration?: string;
}

/** Record persisted in IndexedDB (keyed by `videoId`). */
export interface VideoRecord extends LikedVideo {
  /**
   * Position in YouTube's `myRating=like` response order. Higher = earlier in the
   * API order (best-effort "recently liked"; ordering is not officially guaranteed).
   * Used only for the default sort; never displayed as a like date.
   */
  likedRank: number;
  /** Epoch ms of the most recent sync that returned this video (used for stale-record sweeps). */
  lastSeenAt: number;
}

/** Result sort options. `default` = `likedRank` desc. */
export type SortOrder = "default" | "publishedDesc" | "publishedAsc";

/** Local, non-sensitive sync metadata (no tokens). */
export interface SyncMeta {
  /** Server-derived opaque hash of the Google account ID; mismatch => wipe local data. */
  accountKey: string | null;
  /** Epoch ms of the last successful full reconciliation sync. */
  lastFullSyncAt: number | null;
  /** Epoch ms of the last successful sync (used to throttle repeated app-open syncs). */
  lastSyncedAt?: number | null;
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
  items: LikedVideo[];
  nextPageToken: string | null;
}
