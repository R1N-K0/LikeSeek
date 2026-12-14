import type {
  LikedVideo,
  LikedVideosPageResponse,
  SyncErrorCode,
} from "@/types/video";

const YOUTUBE_PLAYLIST_ITEMS_ENDPOINT =
  "https://www.googleapis.com/youtube/v3/playlistItems";
const LIKED_PLAYLIST_ID = "LL";
const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const PAGE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,256}$/;

const QUOTA_ERROR_REASONS = new Set([
  "quotaExceeded",
  "dailyLimitExceeded",
  "dailyLimitExceededUnreg",
  "rateLimitExceeded",
  "userRateLimitExceeded",
]);

const AUTH_ERROR_REASONS = new Set([
  "authError",
  "invalidCredentials",
  "insufficientPermissions",
]);

export interface YouTubeThumbnail {
  url?: string;
}

export interface YouTubePlaylistItem {
  snippet?: {
    title?: unknown;
    videoOwnerChannelId?: unknown;
    videoOwnerChannelTitle?: unknown;
    resourceId?: {
      videoId?: unknown;
    };
    thumbnails?: {
      medium?: YouTubeThumbnail;
      high?: YouTubeThumbnail;
      default?: YouTubeThumbnail;
    };
  };
  contentDetails?: {
    videoId?: unknown;
    videoPublishedAt?: unknown;
  };
}

interface YouTubePlaylistItemsApiResponse {
  items?: YouTubePlaylistItem[];
  nextPageToken?: unknown;
}

interface YouTubeApiErrorBody {
  error?: {
    code?: number;
    errors?: Array<{ reason?: string }>;
  };
}

export class YouTubeApiError extends Error {
  readonly code: SyncErrorCode;
  readonly httpStatus: number;

  constructor(code: SyncErrorCode, httpStatus: number, message: string) {
    super(message);
    this.name = "YouTubeApiError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export function isValidPageToken(token: string): boolean {
  return PAGE_TOKEN_PATTERN.test(token);
}

/** Allows only https://i.ytimg.com/... thumbnail URLs; returns "" otherwise. */
export function sanitizeThumbnailUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== "string" || rawUrl.length === 0) return "";
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" && parsed.hostname === "i.ytimg.com") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Validates and maps a YouTube `playlistItems.list` item (playlistId=LL) into `LikedVideo`.
 * Drops invalid video IDs and deleted/private/unavailable entries (which lack `videoOwnerChannelId`).
 */
export function mapYouTubePlaylistItem(
  raw: YouTubePlaylistItem,
): LikedVideo | null {
  const snippet = raw.snippet;
  if (!snippet) return null;

  const rawVideoId =
    raw.contentDetails?.videoId ?? snippet.resourceId?.videoId;
  if (typeof rawVideoId !== "string" || !VIDEO_ID_PATTERN.test(rawVideoId)) {
    return null;
  }

  const title = typeof snippet.title === "string" ? snippet.title.trim() : "";
  const channelId =
    typeof snippet.videoOwnerChannelId === "string"
      ? snippet.videoOwnerChannelId.trim()
      : "";
  const channelTitle =
    typeof snippet.videoOwnerChannelTitle === "string"
      ? snippet.videoOwnerChannelTitle.trim()
      : "";

  // Deleted/private/unavailable videos in LL omit videoOwnerChannelId.
  if (!title || !channelId) {
    return null;
  }

  const publishedAt =
    typeof raw.contentDetails?.videoPublishedAt === "string"
      ? raw.contentDetails.videoPublishedAt
      : "";

  const rawThumb =
    snippet.thumbnails?.medium?.url ??
    snippet.thumbnails?.high?.url ??
    snippet.thumbnails?.default?.url;
  const thumbnailUrl = sanitizeThumbnailUrl(rawThumb);

  return {
    videoId: rawVideoId,
    title,
    channelId,
    channelTitle,
    thumbnailUrl,
    publishedAt,
  };
}

export async function fetchLikedVideosPage(
  accessToken: string,
  pageToken?: string,
  fetchImpl: typeof fetch = fetch,
): Promise<LikedVideosPageResponse> {
  if (pageToken !== undefined && !isValidPageToken(pageToken)) {
    throw new YouTubeApiError("UNKNOWN", 400, "Invalid pageToken");
  }

  const params = new URLSearchParams({
    part: "snippet,contentDetails",
    playlistId: LIKED_PLAYLIST_ID,
    maxResults: "50",
  });
  if (pageToken) {
    params.set("pageToken", pageToken);
  }

  let response: Response;
  try {
    response = await fetchImpl(
      `${YOUTUBE_PLAYLIST_ITEMS_ENDPOINT}?${params}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );
  } catch {
    throw new YouTubeApiError(
      "NETWORK_ERROR",
      502,
      "Failed to reach YouTube Data API",
    );
  }

  if (!response.ok) {
    let reason: string | undefined;
    try {
      const errorBody = (await response.json()) as YouTubeApiErrorBody;
      reason = errorBody.error?.errors?.[0]?.reason;
    } catch {
      // Ignore unparseable error bodies
    }

    // Accounts with no liked videos / no YouTube channel may return 404 playlistNotFound.
    if (response.status === 404 && reason === "playlistNotFound") {
      return { items: [], nextPageToken: null };
    }

    if (
      response.status === 401 ||
      (reason && AUTH_ERROR_REASONS.has(reason))
    ) {
      throw new YouTubeApiError(
        "AUTH_EXPIRED",
        401,
        "YouTube authorization expired or invalid",
      );
    }

    if (
      response.status === 403 &&
      reason &&
      QUOTA_ERROR_REASONS.has(reason)
    ) {
      throw new YouTubeApiError(
        "QUOTA_EXCEEDED",
        429,
        "YouTube Data API quota exceeded",
      );
    }

    throw new YouTubeApiError(
      "UNKNOWN",
      502,
      `YouTube Data API returned ${response.status}`,
    );
  }

  const payload = (await response.json()) as YouTubePlaylistItemsApiResponse;
  const items: LikedVideo[] = [];
  if (Array.isArray(payload.items)) {
    for (const rawItem of payload.items) {
      const mapped = mapYouTubePlaylistItem(rawItem);
      if (mapped) items.push(mapped);
    }
  }

  const nextPageToken =
    typeof payload.nextPageToken === "string" &&
    isValidPageToken(payload.nextPageToken)
      ? payload.nextPageToken
      : null;

  return { items, nextPageToken };
}
