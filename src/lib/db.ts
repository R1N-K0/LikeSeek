import type { VideoRecord } from "@/types/video";

/**
 * IndexedDB storage layer (Dexie.js).
 * TODO(opus-5.5): Implement Dexie database schema (`videos` table keyed by `videoId`),
 * `upsertVideos` using `bulkPut`, `getAllVideos`, `getVideoCount`, and `clearVideos`.
 */

export async function getAllVideos(): Promise<VideoRecord[]> {
  return [];
}

export async function getVideoCount(): Promise<number> {
  return 0;
}

export async function upsertVideos(_videos: VideoRecord[]): Promise<void> {
  void _videos;
}

export async function clearVideos(): Promise<void> {
  // Placeholder for Opus 5.5 Dexie implementation
}
