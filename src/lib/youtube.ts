import type {
  LikedVideo,
  LikedVideosPageResponse,
  SyncErrorCode,
} from "@/types/video";

const YOUTUBE_VIDEOS_ENDPOINT =
  "https://www.googleapis.com/youtube/v3/videos";
const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
const PAGE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,256}$/;
const DURATION_PATTERN = /^PT(?:\d+H)?(?:\d+M)?(?:\d+S)?$/;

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

export interface YouTubeVideoItem {
  id?: unknown;
  snippet?: {
    title?: unknown;
    channelId?: unknown;
    channelTitle?: unknown;
    publishedAt?: unknown;
    thumbnails?: {
      medium?: YouTubeThumbnail;
      high?: YouTubeThumbnail;
      default?: YouTubeThumbnail;
    };
  };
  contentDetails?: {
    duration?: unknown;
  };
}

interface YouTubeVideosApiResponse {
  items?: YouTubeVideoItem[];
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
 * Validates and maps a YouTube `videos.list` item into `LikedVideo`.
 * Drops invalid video IDs and deleted/private/unavailable entries gracefully.
 */
export function mapYouTubeVideoItem(raw: YouTubeVideoItem): LikedVideo | null {
  if (typeof raw.id !== "string" || !VIDEO_ID_PATTERN.test(raw.id)) {
    return null;
  }

  const snippet = raw.snippet;
  if (!snippet) return null;

  const title = typeof snippet.title === "string" ? snippet.title.trim() : "";
  const channelId =
    typeof snippet.channelId === "string" ? snippet.channelId.trim() : "";
  const channelTitle =
    typeof snippet.channelTitle === "string" ? snippet.channelTitle.trim() : "";
  const publishedAt =
    typeof snippet.publishedAt === "string" ? snippet.publishedAt : "";

  // Unavailable/deleted/private videos lack valid metadata.
  if (!title || !channelId) {
    return null;
  }

  const rawThumb =
    snippet.thumbnails?.medium?.url ??
    snippet.thumbnails?.high?.url ??
    snippet.thumbnails?.default?.url;
  const thumbnailUrl = sanitizeThumbnailUrl(rawThumb);

  const rawDuration = raw.contentDetails?.duration;
  const duration =
    typeof rawDuration === "string" && DURATION_PATTERN.test(rawDuration)
      ? rawDuration
      : undefined;

  return {
    videoId: raw.id,
    title,
    channelId,
    channelTitle,
    thumbnailUrl,
    publishedAt,
    ...(duration ? { duration } : {}),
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
    myRating: "like",
    maxResults: "50",
  });
  if (pageToken) {
    params.set("pageToken", pageToken);
  }

  let response: Response;
  try {
    response = await fetchImpl(`${YOUTUBE_VIDEOS_ENDPOINT}?${params}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });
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

  const payload = (await response.json()) as YouTubeVideosApiResponse;
  const items: LikedVideo[] = [];
  if (Array.isArray(payload.items)) {
    for (const rawItem of payload.items) {
      const mapped = mapYouTubeVideoItem(rawItem);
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
