import { describe, expect, it } from "vitest";
import type { VideoRecord } from "@/types/video";
import { normalizeText, searchVideos, sortVideos } from "./search";

const video = (
  videoId: string,
  likedRank: number,
  publishedAt: string,
  overrides?: Partial<VideoRecord>,
): VideoRecord => ({
  videoId,
  title: videoId,
  channelId: "c",
  channelTitle: "ch",
  thumbnailUrl: "",
  publishedAt,
  likedRank,
  lastSeenAt: 0,
  ...overrides,
});

const sortFixture = [
  video("a", 1, "2021-01-01T00:00:00Z"),
  video("b", 3, "2019-01-01T00:00:00Z"),
  video("c", 2, "2023-01-01T00:00:00Z"),
];

const ids = (list: VideoRecord[]) => list.map((v) => v.videoId);

describe("normalizeText", () => {
  it("normalizes full-width ASCII, case, and Katakana/Hiragana equivalently", () => {
    expect(normalizeText("Ｐｙｔｈｏｎ １２３")).toBe("python 123");
    expect(normalizeText("アニメ")).toBe("あにめ");
    expect(normalizeText("ｱﾆﾒ")).toBe("あにめ");
    expect(normalizeText("ｶﾞﾝﾀﾞﾑ")).toBe("がんだむ");
  });
});

describe("searchVideos", () => {
  const library: VideoRecord[] = [
    video("v1", 5, "2024-01-01T00:00:00Z", {
      title: "TypeScript Deep Dive for Beginners",
      channelTitle: "Dev Studio",
    }),
    video("v2", 4, "2024-02-01T00:00:00Z", {
      title: "簡単料理レシピ集【10分で完成】",
      channelTitle: "キッチンチャンネル",
    }),
    video("v3", 3, "2024-03-01T00:00:00Z", {
      title: "Ｐｙｔｈｏｎ入門とアニメ解説",
      channelTitle: "Tech Japan",
    }),
    video("v4", 2, "2024-04-01T00:00:00Z", {
      title: "C++ (v20) [Performance] Tips",
      channelTitle: "Systems Lab",
    }),
  ];

  it("returns empty array for empty or whitespace-only queries", () => {
    expect(searchVideos(library, "")).toEqual([]);
    expect(searchVideos(library, "   \u3000  ")).toEqual([]);
  });

  it("matches English titles and channels case-insensitively", () => {
    expect(ids(searchVideos(library, "typescript"))).toEqual(["v1"]);
    expect(ids(searchVideos(library, "dev studio"))).toEqual(["v1"]);
  });

  it("matches Japanese mid-word substrings and Kana/NFKC variations", () => {
    expect(ids(searchVideos(library, "レシピ"))).toEqual(["v2"]);
    expect(ids(searchVideos(library, "れしぴ"))).toEqual(["v2"]);
    expect(ids(searchVideos(library, "きっちん"))).toEqual(["v2"]);
    expect(ids(searchVideos(library, "python あにめ"))).toEqual(["v3"]);
    expect(ids(searchVideos(library, "ｱﾆﾒ"))).toEqual(["v3"]);
  });

  it("supports multi-keyword AND across title and channel with full-width spaces", () => {
    expect(ids(searchVideos(library, "レシピ\u3000キッチン"))).toEqual(["v2"]);
    expect(ids(searchVideos(library, "python\u3000japan"))).toEqual(["v3"]);
    expect(ids(searchVideos(library, "python\u3000キッチン"))).toEqual([]);
  });

  it("treats regex metacharacters safely as literal substrings", () => {
    expect(ids(searchVideos(library, "c++ (v20) [perf"))).toEqual(["v4"]);
    expect(ids(searchVideos(library, "(a+)+$"))).toEqual([]);
  });

  it("searches 5,000 videos well within the ~100 ms budget", () => {
    const large: VideoRecord[] = Array.from({ length: 5000 }, (_, i) =>
      video(`id-${i}`, i, "2024-01-01T00:00:00Z", {
        title: `動画タイトル ${i} TypeScript チュートリアル`,
        channelTitle: `チャンネル ${i % 100}`,
      }),
    );

    // Warm cache + measure steady-state keystroke search
    searchVideos(large, "typescript");
    const start = performance.now();
    const matches = searchVideos(large, "ちゅーとりある\u30004999");
    const elapsedMs = performance.now() - start;

    expect(ids(matches)).toEqual(["id-4999"]);
    expect(elapsedMs).toBeLessThan(100);
  });
});

describe("sortVideos", () => {
  it("default sorts by likedRank descending", () => {
    expect(ids(sortVideos(sortFixture, "default"))).toEqual(["b", "c", "a"]);
  });

  it("publishedDesc sorts newest first", () => {
    expect(ids(sortVideos(sortFixture, "publishedDesc"))).toEqual([
      "c",
      "a",
      "b",
    ]);
  });

  it("publishedAsc sorts oldest first", () => {
    expect(ids(sortVideos(sortFixture, "publishedAsc"))).toEqual([
      "b",
      "a",
      "c",
    ]);
  });

  it("does not mutate the input", () => {
    sortVideos(sortFixture, "publishedDesc");
    expect(ids(sortFixture)).toEqual(["a", "b", "c"]);
  });
});
