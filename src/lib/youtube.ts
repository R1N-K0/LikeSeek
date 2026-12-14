import type { LikedVideosPageResponse } from "@/types/video";

/**
 * Server-side YouTube Data API v3 client (`videos.list` with `myRating=like`).
 * TODO(opus-5.5): Implement `fetchLikedVideosPage` calling
 * `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&myRating=like&maxResults=50`
 * with bearer access token, resilient handling for deleted/private items, and quota/auth error mapping.
 */

export async function fetchLikedVideosPage(
  _accessToken: string,
  _pageToken?: string,
): Promise<LikedVideosPageResponse> {
  void _accessToken;
  void _pageToken;
  throw new Error("Not implemented: assign to Opus 5.5 in Phase 2");
}
