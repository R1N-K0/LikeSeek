import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth", () => ({
  getServerAccessToken: vi.fn(),
}));

vi.mock("@/lib/youtube", async () => {
  const actual = await vi.importActual<typeof import("@/lib/youtube")>(
    "@/lib/youtube",
  );
  return {
    ...actual,
    fetchLikedVideosPage: vi.fn(),
  };
});

import { getServerAccessToken } from "@/lib/auth";
import { fetchLikedVideosPage, YouTubeApiError } from "@/lib/youtube";
import { GET } from "./route";

describe("GET /api/youtube/liked", () => {
  it("blocks cross-site requests via Sec-Fetch-Site with 403 and no-store", async () => {
    const req = new NextRequest("http://localhost:3000/api/youtube/liked", {
      headers: { "sec-fetch-site": "cross-site" },
    });
    const res = await GET(req);
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ error: "FORBIDDEN" });
  });

  it("rejects malformed pageToken with 400 and Cache-Control: no-store", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/youtube/liked?pageToken=bad%20token!",
    );
    const res = await GET(req);
    expect(res.status).toBe(400);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ error: "INVALID_PAGE_TOKEN" });
  });

  it("returns 401 AUTH_EXPIRED with no-store when unauthenticated", async () => {
    vi.mocked(getServerAccessToken).mockResolvedValueOnce({
      status: "unauthenticated",
    });

    const req = new NextRequest("http://localhost:3000/api/youtube/liked");
    const res = await GET(req);
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ error: "AUTH_EXPIRED" });
  });

  it("proxies YouTube page with Cache-Control: no-store and attaches refreshed httpOnly cookie", async () => {
    vi.mocked(getServerAccessToken).mockResolvedValueOnce({
      status: "ok",
      accessToken: "server-token-never-exposed",
      refreshedCookie: {
        name: "authjs.session-token",
        value: "encrypted-jwt",
        secure: false,
      },
    });
    vi.mocked(fetchLikedVideosPage).mockResolvedValueOnce({
      items: [
        {
          videoId: "dQw4w9WgXcQ",
          title: "Video",
          channelId: "UC1",
          channelTitle: "Channel",
          thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
          publishedAt: "2024-01-01T00:00:00Z",
        },
      ],
      nextPageToken: "NEXT_1",
    });

    const req = new NextRequest(
      "http://localhost:3000/api/youtube/liked?pageToken=PAGE_1",
    );
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const bodyText = await res.text();
    expect(bodyText).not.toContain("server-token-never-exposed");
    expect(JSON.parse(bodyText)).toEqual({
      items: [
        {
          videoId: "dQw4w9WgXcQ",
          title: "Video",
          channelId: "UC1",
          channelTitle: "Channel",
          thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
          publishedAt: "2024-01-01T00:00:00Z",
        },
      ],
      nextPageToken: "NEXT_1",
    });

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("authjs.session-token=encrypted-jwt");
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("max-age=2592000");
  });

  it("maps QUOTA_EXCEEDED from YouTubeApiError to 429 with no-store", async () => {
    vi.mocked(getServerAccessToken).mockResolvedValueOnce({
      status: "ok",
      accessToken: "tok",
    });
    vi.mocked(fetchLikedVideosPage).mockRejectedValueOnce(
      new YouTubeApiError("QUOTA_EXCEEDED", 429, "Quota exceeded"),
    );

    const req = new NextRequest("http://localhost:3000/api/youtube/liked");
    const res = await GET(req);
    expect(res.status).toBe(429);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ error: "QUOTA_EXCEEDED" });
  });
});
