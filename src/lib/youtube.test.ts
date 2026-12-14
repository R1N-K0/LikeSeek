import { describe, expect, it, vi } from "vitest";
import {
  fetchLikedVideosPage,
  fetchMyYouTubeChannel,
  isValidPageToken,
  mapYouTubePlaylistItem,
  sanitizeAvatarUrl,
  sanitizeThumbnailUrl,
  YouTubeApiError,
} from "./youtube";

describe("isValidPageToken", () => {
  it("accepts short URL-safe tokens", () => {
    expect(isValidPageToken("CAUQAA")).toBe(true);
    expect(isValidPageToken("CDIQAA_123-xyz")).toBe(true);
  });

  it("rejects empty, overly long, or unsafe tokens", () => {
    expect(isValidPageToken("")).toBe(false);
    expect(isValidPageToken("abc&part=evil")).toBe(false);
    expect(isValidPageToken("../secret")).toBe(false);
    expect(isValidPageToken("a".repeat(257))).toBe(false);
  });
});

describe("sanitizeThumbnailUrl", () => {
  it("allows only https://i.ytimg.com/... URLs", () => {
    expect(
      sanitizeThumbnailUrl("https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg"),
    ).toBe("https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg");
  });

  it("rejects non-https, spoofed hostnames, and javascript URLs", () => {
    expect(
      sanitizeThumbnailUrl("http://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg"),
    ).toBe("");
    expect(
      sanitizeThumbnailUrl("https://i.ytimg.com.evil.com/x.jpg"),
    ).toBe("");
    expect(sanitizeThumbnailUrl("javascript:alert(1)")).toBe("");
    expect(sanitizeThumbnailUrl("https://example.com/thumb.jpg")).toBe("");
    expect(sanitizeThumbnailUrl(undefined)).toBe("");
  });
});

describe("mapYouTubePlaylistItem", () => {
  it("maps valid LL playlist items using videoOwnerChannel and videoPublishedAt", () => {
    const valid = mapYouTubePlaylistItem({
      snippet: {
        title: "Sample Video",
        videoOwnerChannelId: "UC123",
        videoOwnerChannelTitle: "Sample Channel",
        resourceId: { videoId: "dQw4w9WgXcQ" },
        thumbnails: {
          medium: { url: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg" },
        },
      },
      contentDetails: {
        videoId: "dQw4w9WgXcQ",
        videoPublishedAt: "2024-05-01T00:00:00Z",
      },
    });

    expect(valid).toEqual({
      videoId: "dQw4w9WgXcQ",
      title: "Sample Video",
      channelId: "UC123",
      channelTitle: "Sample Channel",
      thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
      publishedAt: "2024-05-01T00:00:00Z",
    });

    // Invalid videoId format -> dropped
    expect(
      mapYouTubePlaylistItem({
        snippet: {
          title: "Bad",
          videoOwnerChannelId: "UC1",
          videoOwnerChannelTitle: "Ch",
          resourceId: { videoId: "too-short" },
        },
      }),
    ).toBeNull();

    // Deleted/private video in LL omits videoOwnerChannelId -> dropped
    expect(
      mapYouTubePlaylistItem({
        snippet: {
          title: "Deleted video",
          resourceId: { videoId: "dQw4w9WgXcQ" },
        },
        contentDetails: { videoId: "dQw4w9WgXcQ" },
      }),
    ).toBeNull();
  });

  it("stores empty thumbnailUrl when source URL is not i.ytimg.com", () => {
    const item = mapYouTubePlaylistItem({
      snippet: {
        title: "Valid Title",
        videoOwnerChannelId: "UC1",
        videoOwnerChannelTitle: "Channel",
        resourceId: { videoId: "abcdefghijk" },
        thumbnails: { default: { url: "https://evil.example/img.jpg" } },
      },
      contentDetails: {
        videoId: "abcdefghijk",
        videoPublishedAt: "2024-01-01T00:00:00Z",
      },
    });

    expect(item?.thumbnailUrl).toBe("");
  });
});

describe("fetchLikedVideosPage", () => {
  it("fetches playlistId=LL, drops malformed items, and returns nextPageToken", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          nextPageToken: "NEXT_PAGE_2",
          items: [
            {
              snippet: {
                title: "Good Video",
                videoOwnerChannelId: "UC1",
                videoOwnerChannelTitle: "Chan",
                resourceId: { videoId: "12345678901" },
                thumbnails: {
                  medium: { url: "https://i.ytimg.com/vi/12345678901/mq.jpg" },
                },
              },
              contentDetails: {
                videoId: "12345678901",
                videoPublishedAt: "2024-01-01T00:00:00Z",
              },
            },
            {
              snippet: {
                title: "Deleted video",
                resourceId: { videoId: "99999999999" },
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const page = await fetchLikedVideosPage("token-abc", "PAGE_1", mockFetch);
    const calledUrl = String(mockFetch.mock.calls[0]?.[0] ?? "");
    expect(calledUrl).toContain("playlistItems?");
    expect(calledUrl).toContain("playlistId=LL");
    expect(calledUrl).toContain("maxResults=50");
    expect(calledUrl).toContain("pageToken=PAGE_1");
    expect(calledUrl).toContain("fields=");
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.videoId).toBe("12345678901");
    expect(page.nextPageToken).toBe("NEXT_PAGE_2");
  });

  it("returns empty page gracefully on 404 playlistNotFound", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 404, errors: [{ reason: "playlistNotFound" }] },
        }),
        { status: 404 },
      ),
    );

    const page = await fetchLikedVideosPage("token-abc", undefined, mockFetch);
    expect(page).toEqual({ items: [], nextPageToken: null });
  });

  it("maps 403 quotaExceeded to QUOTA_EXCEEDED without retrying", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: 403, errors: [{ reason: "quotaExceeded" }] },
        }),
        { status: 403 },
      ),
    );

    await expect(
      fetchLikedVideosPage("token-abc", undefined, mockFetch),
    ).rejects.toMatchObject({
      name: "YouTubeApiError",
      code: "QUOTA_EXCEEDED",
      httpStatus: 429,
    } satisfies Partial<YouTubeApiError>);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it("maps 401 to AUTH_EXPIRED", async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({}), { status: 401 }));

    await expect(
      fetchLikedVideosPage("token-abc", undefined, mockFetch),
    ).rejects.toMatchObject({
      code: "AUTH_EXPIRED",
      httpStatus: 401,
    });
  });

  it("maps network failures to NETWORK_ERROR", async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(
      fetchLikedVideosPage("token-abc", undefined, mockFetch),
    ).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });
  });
});

describe("sanitizeAvatarUrl & fetchMyYouTubeChannel", () => {
  it("allows only trusted YouTube avatar hosts over https", () => {
    expect(sanitizeAvatarUrl("https://yt3.ggpht.com/abc=s88")).toBe(
      "https://yt3.ggpht.com/abc=s88",
    );
    expect(sanitizeAvatarUrl("https://yt3.googleusercontent.com/xyz=s88")).toBe(
      "https://yt3.googleusercontent.com/xyz=s88",
    );
    expect(sanitizeAvatarUrl("http://yt3.ggpht.com/abc")).toBe("");
    expect(sanitizeAvatarUrl("https://evil.example/a.png")).toBe("");
  });

  it("maps channel display name, @handle, and avatarUrl", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [
            {
              snippet: {
                title: "Sample User",
                customUrl: "@sampleuser",
                thumbnails: {
                  default: { url: "https://yt3.ggpht.com/avatar=s88" },
                },
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const profile = await fetchMyYouTubeChannel("tok", mockFetch);
    expect(profile).toEqual({
      name: "Sample User",
      handle: "@sampleuser",
      avatarUrl: "https://yt3.ggpht.com/avatar=s88",
    });
  });

  it("returns null gracefully when channel fetch fails", async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("{}", { status: 403 }));
    expect(await fetchMyYouTubeChannel("tok", mockFetch)).toBeNull();
  });
});
