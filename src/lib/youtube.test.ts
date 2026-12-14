import { describe, expect, it, vi } from "vitest";
import {
  fetchLikedVideosPage,
  isValidPageToken,
  mapYouTubeVideoItem,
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

describe("mapYouTubeVideoItem", () => {
  it("maps valid video items and drops invalid/unavailable entries", () => {
    const valid = mapYouTubeVideoItem({
      id: "dQw4w9WgXcQ",
      snippet: {
        title: "Sample Video",
        channelId: "UC123",
        channelTitle: "Sample Channel",
        publishedAt: "2024-05-01T00:00:00Z",
        thumbnails: {
          medium: { url: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg" },
        },
      },
      contentDetails: { duration: "PT3M33S" },
    });

    expect(valid).toEqual({
      videoId: "dQw4w9WgXcQ",
      title: "Sample Video",
      channelId: "UC123",
      channelTitle: "Sample Channel",
      thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
      publishedAt: "2024-05-01T00:00:00Z",
      duration: "PT3M33S",
    });

    // Invalid videoId format -> dropped
    expect(
      mapYouTubeVideoItem({
        id: "too-short",
        snippet: { title: "Bad", channelId: "UC1", channelTitle: "Ch" },
      }),
    ).toBeNull();

    // Deleted/private video missing channelId -> dropped
    expect(
      mapYouTubeVideoItem({
        id: "dQw4w9WgXcQ",
        snippet: { title: "Deleted video", channelId: "", channelTitle: "" },
      }),
    ).toBeNull();
  });

  it("stores empty thumbnailUrl when source URL is not i.ytimg.com", () => {
    const item = mapYouTubeVideoItem({
      id: "abcdefghijk",
      snippet: {
        title: "Valid Title",
        channelId: "UC1",
        channelTitle: "Channel",
        publishedAt: "2024-01-01T00:00:00Z",
        thumbnails: { default: { url: "https://evil.example/img.jpg" } },
      },
    });

    expect(item?.thumbnailUrl).toBe("");
  });
});

describe("fetchLikedVideosPage", () => {
  it("fetches a page, drops malformed items, and returns nextPageToken", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          nextPageToken: "NEXT_PAGE_2",
          items: [
            {
              id: "12345678901",
              snippet: {
                title: "Good Video",
                channelId: "UC1",
                channelTitle: "Chan",
                publishedAt: "2024-01-01T00:00:00Z",
                thumbnails: {
                  medium: { url: "https://i.ytimg.com/vi/12345678901/mq.jpg" },
                },
              },
              contentDetails: { duration: "PT1M2S" },
            },
            {
              id: "bad-id",
              snippet: { title: "Dropped", channelId: "UC2" },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const page = await fetchLikedVideosPage("token-abc", "PAGE_1", mockFetch);
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.videoId).toBe("12345678901");
    expect(page.nextPageToken).toBe("NEXT_PAGE_2");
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
