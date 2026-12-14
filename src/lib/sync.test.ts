import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LikedVideo, LikedVideosPageResponse } from "@/types/video";
import {
  clearVideos,
  getAllVideos,
  getSyncMeta,
  resetDbInstanceForTest,
  setSyncMeta,
  upsertVideos,
} from "./db";
import { sortVideos } from "./search";
import {
  AUTO_SYNC_COOLDOWN_MS,
  FULL_SYNC_INTERVAL_MS,
  reconcileAccount,
  SyncError,
  syncLikedVideos,
} from "./sync";

const makeLiked = (id: string, title = id): LikedVideo => ({
  videoId: id,
  title,
  channelId: "UC1",
  channelTitle: "Channel",
  thumbnailUrl: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`,
  publishedAt: "2024-01-01T00:00:00Z",
});

describe("sync engine (sync.ts)", () => {
  beforeEach(async () => {
    await clearVideos();
  });

  afterEach(async () => {
    await clearVideos();
    resetDbInstanceForTest();
  });

  it("follows nextPageToken even when a page has <50 items and sweeps stale records on full sync", async () => {
    // Seed an old video that was un-liked and should be swept after full sync succeeds.
    await upsertVideos([
      {
        ...makeLiked("staleVideo1"),
        likedRank: 50,
        lastSeenAt: 1_000,
      },
    ]);
    await setSyncMeta({ accountKey: "acct-A", lastFullSyncAt: null });

    const fetchPage = vi
      .fn<(pageToken?: string) => Promise<LikedVideosPageResponse>>()
      .mockResolvedValueOnce({
        items: [makeLiked("video000001"), makeLiked("video000002")],
        nextPageToken: "p2",
      })
      .mockResolvedValueOnce({
        items: [makeLiked("video000003")],
        nextPageToken: null,
      });

    const result = await syncLikedVideos({
      accountKey: "acct-A",
      fetchPage,
      now: () => 10_000,
    });

    expect(result).toEqual({ mode: "full", fetchedCount: 3, removedCount: 1 });
    expect(fetchPage).toHaveBeenCalledTimes(2);

    const stored = sortVideos(await getAllVideos(), "default");
    expect(stored.map((v) => v.videoId)).toEqual([
      "video000001",
      "video000002",
      "video000003",
    ]);

    const meta = await getSyncMeta();
    expect(meta.accountKey).toBe("acct-A");
    expect(meta.lastFullSyncAt).toBe(10_000);
  });

  it("never sweeps stale records if a full sync fails halfway through (e.g. QUOTA_EXCEEDED)", async () => {
    await upsertVideos([
      {
        ...makeLiked("cachedOld01"),
        likedRank: 100,
        lastSeenAt: 1_000,
      },
    ]);
    await setSyncMeta({ accountKey: "acct-A", lastFullSyncAt: 1_000 });

    const fetchPage = vi
      .fn<(pageToken?: string) => Promise<LikedVideosPageResponse>>()
      .mockResolvedValueOnce({
        items: [makeLiked("freshPage01")],
        nextPageToken: "p2",
      })
      .mockRejectedValueOnce(new SyncError("QUOTA_EXCEEDED"));

    await expect(
      syncLikedVideos({
        accountKey: "acct-A",
        mode: "full",
        fetchPage,
        now: () => 20_000,
      }),
    ).rejects.toMatchObject({ code: "QUOTA_EXCEEDED" });

    // Only 2 calls total (no retry loop on quotaExceeded)
    expect(fetchPage).toHaveBeenCalledTimes(2);

    // Existing cached video is preserved and lastFullSyncAt was NOT advanced
    const storedIds = (await getAllVideos()).map((v) => v.videoId).sort();
    expect(storedIds).toEqual(["cachedOld01", "freshPage01"]);
    expect((await getSyncMeta()).lastFullSyncAt).toBe(1_000);
  });

  it("runs incremental sync within 7 days, stops at cached-only page, and ranks new videos highest", async () => {
    const lastFull = 100_000;
    await upsertVideos([
      { ...makeLiked("existing001"), likedRank: 500, lastSeenAt: lastFull },
      { ...makeLiked("existing002"), likedRank: 499, lastSeenAt: lastFull },
      { ...makeLiked("existing003"), likedRank: 498, lastSeenAt: lastFull },
    ]);
    await setSyncMeta({ accountKey: "acct-A", lastFullSyncAt: lastFull });

    const fetchPage = vi
      .fn<(pageToken?: string) => Promise<LikedVideosPageResponse>>()
      // Page 1 has 2 new + 1 cached -> continue to page 2
      .mockResolvedValueOnce({
        items: [
          makeLiked("newestVid01"),
          makeLiked("newestVid02"),
          makeLiked("existing001"),
        ],
        nextPageToken: "p2",
      })
      // Page 2 has only cached videos -> stop early without calling p3!
      .mockResolvedValueOnce({
        items: [makeLiked("existing002")],
        nextPageToken: "p3",
      });

    const result = await syncLikedVideos({
      accountKey: "acct-A",
      fetchPage,
      now: () => lastFull + 60_000,
    });

    expect(result.mode).toBe("incremental");
    expect(result.removedCount).toBe(0);
    expect(fetchPage).toHaveBeenCalledTimes(2);

    const ordered = sortVideos(await getAllVideos(), "default");
    expect(ordered.map((v) => v.videoId)).toEqual([
      "newestVid01",
      "newestVid02",
      "existing001",
      "existing002",
      "existing003",
    ]);
  });

  it("triggers full reconciliation automatically once lastFullSyncAt is >= 7 days old", async () => {
    const lastFull = 1_000_000;
    await upsertVideos([
      { ...makeLiked("unlikedVid1"), likedRank: 20, lastSeenAt: lastFull },
      { ...makeLiked("stillLiked1"), likedRank: 10, lastSeenAt: lastFull },
    ]);
    await setSyncMeta({ accountKey: "acct-A", lastFullSyncAt: lastFull });

    const fetchPage = vi
      .fn<(pageToken?: string) => Promise<LikedVideosPageResponse>>()
      .mockResolvedValueOnce({
        items: [makeLiked("stillLiked1")],
        nextPageToken: null,
      });

    const result = await syncLikedVideos({
      accountKey: "acct-A",
      fetchPage,
      now: () => lastFull + FULL_SYNC_INTERVAL_MS,
    });

    expect(result).toEqual({ mode: "full", fetchedCount: 1, removedCount: 1 });
    expect((await getAllVideos()).map((v) => v.videoId)).toEqual([
      "stillLiked1",
    ]);
  });

  it("wipes all local data when a different Google account signs in", async () => {
    await upsertVideos([
      { ...makeLiked("acctAVideo1"), likedRank: 10, lastSeenAt: 1000 },
    ]);
    await setSyncMeta({ accountKey: "acct-A", lastFullSyncAt: 1000 });

    const { wiped } = await reconcileAccount("acct-B");
    expect(wiped).toBe(true);
    expect(await getAllVideos()).toEqual([]);
    expect(await getSyncMeta()).toEqual({
      accountKey: "acct-B",
      lastFullSyncAt: null,
      lastSyncedAt: null,
    });
  });

  it("skips automatic startup sync inside the 5-minute cooldown while manual sync always runs", async () => {
    const t0 = 500_000;
    await upsertVideos([
      { ...makeLiked("cached00001"), likedRank: 100, lastSeenAt: t0 },
    ]);
    await setSyncMeta({
      accountKey: "acct-A",
      lastFullSyncAt: t0,
      lastSyncedAt: t0,
    });

    const fetchPage = vi
      .fn<(pageToken?: string) => Promise<LikedVideosPageResponse>>()
      .mockResolvedValue({
        items: [makeLiked("cached00001")],
        nextPageToken: null,
      });

    // Automatic startup sync 1 minute later -> skipped (0 API units!)
    const autoResult = await syncLikedVideos({
      accountKey: "acct-A",
      respectCooldown: true,
      fetchPage,
      now: () => t0 + 60_000,
    });
    expect(autoResult.skipped).toBe(true);
    expect(fetchPage).toHaveBeenCalledTimes(0);

    // Manual refresh button (respectCooldown: false) -> runs immediately
    const manualResult = await syncLikedVideos({
      accountKey: "acct-A",
      respectCooldown: false,
      fetchPage,
      now: () => t0 + 60_000,
    });
    expect(manualResult.skipped).toBeUndefined();
    expect(fetchPage).toHaveBeenCalledTimes(1);

    // Automatic startup sync after cooldown expires -> runs
    await syncLikedVideos({
      accountKey: "acct-A",
      respectCooldown: true,
      fetchPage,
      now: () => t0 + 60_000 + AUTO_SYNC_COOLDOWN_MS,
    });
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("guards against concurrent sync calls so only one pass runs at a time", async () => {
    let resolvePage!: (page: LikedVideosPageResponse) => void;
    const fetchPage = vi
      .fn<(pageToken?: string) => Promise<LikedVideosPageResponse>>()
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvePage = resolve;
          }),
      );

    const first = syncLikedVideos({ accountKey: "acct-A", fetchPage });
    const second = syncLikedVideos({ accountKey: "acct-A", fetchPage });

    // Wait a tick for async DB setup before resolving the single fetch call
    await vi.waitFor(() => {
      expect(fetchPage).toHaveBeenCalledTimes(1);
    });
    resolvePage({ items: [makeLiked("singlePass1")], nextPageToken: null });

    const [r1, r2] = await Promise.all([first, second]);
    expect(r1).toEqual(r2);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("aborts cleanly without writing late pages into IndexedDB (sign-out race safety)", async () => {
    const controller = new AbortController();
    let resolvePage!: (page: LikedVideosPageResponse) => void;
    const fetchPage = vi
      .fn<(pageToken?: string) => Promise<LikedVideosPageResponse>>()
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvePage = resolve;
          }),
      );

    const syncPromise = syncLikedVideos({
      accountKey: "acct-A",
      signal: controller.signal,
      fetchPage,
    });

    await vi.waitFor(() => {
      expect(fetchPage).toHaveBeenCalledTimes(1);
    });

    // Simulate user clicking Sign Out while page 1 is in flight
    controller.abort();
    await clearVideos();
    resolvePage({ items: [makeLiked("lateVideo01")], nextPageToken: null });

    const result = await syncPromise;
    expect(result.aborted).toBe(true);
    expect(await getAllVideos()).toEqual([]);
  });
});
