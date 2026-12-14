import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { VideoRecord } from "@/types/video";
import {
  clearVideos,
  deleteStaleVideos,
  getAllVideos,
  getMaxLikedRank,
  getSyncMeta,
  getVideoCount,
  resetDbInstanceForTest,
  setSyncMeta,
  upsertVideos,
} from "./db";

const makeVideo = (
  videoId: string,
  likedRank: number,
  lastSeenAt: number,
  title = videoId,
): VideoRecord => ({
  videoId,
  title,
  channelId: "ch-1",
  channelTitle: "Channel One",
  thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg",
  publishedAt: "2024-01-01T00:00:00Z",
  likedRank,
  lastSeenAt,
});

describe("IndexedDB persistence (db.ts)", () => {
  beforeEach(async () => {
    await clearVideos();
  });

  afterEach(async () => {
    await clearVideos();
    resetDbInstanceForTest();
  });

  it("upserts videos by videoId without duplicates and updates changed metadata", async () => {
    await upsertVideos([
      makeVideo("aaaaaaaaaaa", 10, 1000, "Old Title"),
      makeVideo("bbbbbbbbbbb", 20, 1000, "Second"),
    ]);

    expect(await getVideoCount()).toBe(2);
    expect(await getMaxLikedRank()).toBe(20);

    await upsertVideos([makeVideo("aaaaaaaaaaa", 30, 2000, "Updated Title")]);

    expect(await getVideoCount()).toBe(2);
    expect(await getMaxLikedRank()).toBe(30);

    const all = await getAllVideos();
    const updated = all.find((v) => v.videoId === "aaaaaaaaaaa");
    expect(updated?.title).toBe("Updated Title");
    expect(updated?.likedRank).toBe(30);
  });

  it("deletes only stale videos older than the full sync pass timestamp", async () => {
    await upsertVideos([
      makeVideo("old_video_1", 1, 1000),
      makeVideo("kept_video1", 2, 5000),
      makeVideo("kept_video2", 3, 5500),
    ]);

    const removed = await deleteStaleVideos(5000);
    expect(removed).toBe(1);

    const remaining = await getAllVideos();
    expect(remaining.map((v) => v.videoId).sort()).toEqual([
      "kept_video1",
      "kept_video2",
    ]);
  });

  it("persists and merges SyncMeta and clears both videos and meta atomically", async () => {
    expect(await getSyncMeta()).toEqual({
      accountKey: null,
      lastFullSyncAt: null,
      lastSyncedAt: null,
    });

    await setSyncMeta({ accountKey: "acct-hash-1" });
    await setSyncMeta({ lastFullSyncAt: 123456789 });
    expect(await getSyncMeta()).toEqual({
      accountKey: "acct-hash-1",
      lastFullSyncAt: 123456789,
      lastSyncedAt: null,
    });

    await upsertVideos([makeVideo("aaaaaaaaaaa", 1, 1000)]);
    await clearVideos();

    expect(await getVideoCount()).toBe(0);
    expect(await getSyncMeta()).toEqual({
      accountKey: null,
      lastFullSyncAt: null,
      lastSyncedAt: null,
    });
  });
});
