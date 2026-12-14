import Dexie, { type EntityTable } from "dexie";
import type { SyncMeta, VideoRecord } from "@/types/video";

const DB_NAME = "likeseek";
const SYNC_META_KEY = "sync";

interface SyncMetaRow extends SyncMeta {
  key: typeof SYNC_META_KEY;
}

class LikeSeekDatabase extends Dexie {
  videos!: EntityTable<VideoRecord, "videoId">;
  meta!: EntityTable<SyncMetaRow, "key">;

  constructor() {
    super(DB_NAME);
    this.version(1).stores({
      videos: "videoId, likedRank, lastSeenAt, publishedAt",
      meta: "key",
    });
  }
}

let dbInstance: LikeSeekDatabase | null = null;

function hasIndexedDB(): boolean {
  return typeof indexedDB !== "undefined";
}

function getDb(): LikeSeekDatabase | null {
  if (!hasIndexedDB()) return null;
  if (!dbInstance) {
    dbInstance = new LikeSeekDatabase();
  }
  return dbInstance;
}

/** For tests: closes and resets the singleton Dexie instance. */
export function resetDbInstanceForTest(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export async function getAllVideos(): Promise<VideoRecord[]> {
  const db = getDb();
  if (!db) return [];
  return db.videos.toArray();
}

export async function getVideoCount(): Promise<number> {
  const db = getDb();
  if (!db) return 0;
  return db.videos.count();
}

export async function getMaxLikedRank(): Promise<number> {
  const db = getDb();
  if (!db) return 0;
  const top = await db.videos.orderBy("likedRank").last();
  return top ? top.likedRank : 0;
}

export async function upsertVideos(
  videos: readonly VideoRecord[],
): Promise<void> {
  if (videos.length === 0) return;
  const db = getDb();
  if (!db) return;
  await db.videos.bulkPut([...videos]);
}

/**
 * Removes records not seen since `seenBeforeMs`.
 * Must ONLY be called after a fully successful full reconciliation sync.
 */
export async function deleteStaleVideos(seenBeforeMs: number): Promise<number> {
  const db = getDb();
  if (!db) return 0;
  return db.videos.where("lastSeenAt").below(seenBeforeMs).delete();
}

export async function getSyncMeta(): Promise<SyncMeta> {
  const db = getDb();
  if (!db) {
    return { accountKey: null, lastFullSyncAt: null, lastSyncedAt: null };
  }
  const row = await db.meta.get(SYNC_META_KEY);
  return {
    accountKey: row?.accountKey ?? null,
    lastFullSyncAt: row?.lastFullSyncAt ?? null,
    lastSyncedAt: row?.lastSyncedAt ?? null,
  };
}

export async function setSyncMeta(patch: Partial<SyncMeta>): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.transaction("rw", db.meta, async () => {
    const current = await db.meta.get(SYNC_META_KEY);
    await db.meta.put({
      key: SYNC_META_KEY,
      accountKey:
        patch.accountKey !== undefined
          ? patch.accountKey
          : (current?.accountKey ?? null),
      lastFullSyncAt:
        patch.lastFullSyncAt !== undefined
          ? patch.lastFullSyncAt
          : (current?.lastFullSyncAt ?? null),
      lastSyncedAt:
        patch.lastSyncedAt !== undefined
          ? patch.lastSyncedAt
          : (current?.lastSyncedAt ?? null),
    });
  });
}

/** Wipes all cached videos and local sync metadata in a single transaction. */
export async function clearVideos(): Promise<void> {
  const db = getDb();
  if (!db) return;
  await db.transaction("rw", db.videos, db.meta, async () => {
    await db.videos.clear();
    await db.meta.clear();
  });
}
