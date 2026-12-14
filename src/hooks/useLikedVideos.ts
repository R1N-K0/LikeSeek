import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AuthStatus, SyncState, VideoRecord } from "@/types/video";
import { clearVideos, getAllVideos } from "@/lib/db";
import { INITIAL_SYNC_STATE, syncLikedVideos } from "@/lib/sync";

export interface LikedVideosState {
  /** All cached videos (in-memory copy of IndexedDB). */
  videos: readonly VideoRecord[];
  authStatus: AuthStatus;
  syncState: SyncState;
  signIn: () => void;
  /** Explicit sign-out: wipes local video data, then ends the session. */
  signOut: () => Promise<void>;
  sync: () => Promise<void>;
  /** Wipes local video data without signing out. */
  clearLocalData: () => Promise<void>;
}

/** Auth state, cached video loading, and sync lifecycle. */
export function useLikedVideos(): LikedVideosState {
  const router = useRouter();
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  // TODO(opus-5.5): Derive from Auth.js session (incl. accountKey check & wipe) in Phase 2.
  const [authStatus, setAuthStatus] = useState<AuthStatus>("unauthenticated");
  const [syncState, setSyncState] = useState<SyncState>(INITIAL_SYNC_STATE);
  const syncInFlight = useRef(false);

  useEffect(() => {
    let active = true;
    // Best-effort: reduce browser eviction of IndexedDB (notably Safari).
    void navigator.storage?.persist?.().catch(() => false);
    getAllVideos()
      .then((cached) => {
        if (active) setVideos(cached);
      })
      .catch(() => {
        // Keep empty state gracefully if IndexedDB is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(() => {
    // TODO(opus-5.5): Replace with Auth.js `signIn("google")` in Phase 2
    router.push("/api/auth/signin");
  }, [router]);

  const signOut = useCallback(async () => {
    await clearVideos();
    setVideos([]);
    setAuthStatus("unauthenticated");
    // TODO(opus-5.5): Replace with Auth.js `signOut()` in Phase 2
    router.push("/api/auth/signout");
  }, [router]);

  const sync = useCallback(async () => {
    if (syncInFlight.current) return;
    syncInFlight.current = true;
    setSyncState((prev) => ({
      ...prev,
      status: "syncing",
      isInitialSync: videos.length === 0,
      fetchedCount: 0,
      errorCode: null,
    }));

    try {
      const { fetchedCount } = await syncLikedVideos({
        onProgress: (count) => {
          setSyncState((prev) => ({ ...prev, fetchedCount: count }));
        },
      });
      setVideos(await getAllVideos());
      setSyncState({
        status: "idle",
        isInitialSync: false,
        fetchedCount,
        lastSyncedAt: Date.now(),
        errorCode: null,
      });
    } catch {
      setSyncState((prev) => ({
        ...prev,
        status: "error",
        isInitialSync: false,
        errorCode: "UNKNOWN",
      }));
    } finally {
      syncInFlight.current = false;
    }
  }, [videos.length]);

  const clearLocalData = useCallback(async () => {
    await clearVideos();
    setVideos([]);
  }, []);

  return {
    videos,
    authStatus,
    syncState,
    signIn,
    signOut,
    sync,
    clearLocalData,
  };
}
