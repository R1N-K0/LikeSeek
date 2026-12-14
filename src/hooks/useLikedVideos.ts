import { useCallback, useEffect, useRef, useState } from "react";
import { signIn as authSignIn, signOut as authSignOut } from "next-auth/react";
import type {
  AuthStatus,
  SyncState,
  VideoRecord,
  YouTubeChannelProfile,
} from "@/types/video";
import { clearVideos, getAllVideos } from "@/lib/db";
import {
  INITIAL_SYNC_STATE,
  reconcileAccount,
  SyncError,
  syncLikedVideos,
} from "@/lib/sync";

interface ClientSessionPayload {
  accountKey?: string;
  channel?: YouTubeChannelProfile | null;
  error?: "RefreshTokenError";
}

export interface LikedVideosState {
  /** All cached videos (in-memory copy of IndexedDB). */
  videos: readonly VideoRecord[];
  authStatus: AuthStatus;
  channel: YouTubeChannelProfile | null;
  syncState: SyncState;
  signIn: () => void;
  /** Opens Google account picker so user can switch accounts (old cache wiped on switch). */
  switchAccount: () => void;
  /** Explicit sign-out: aborts any in-flight sync, wipes local video data, then ends the session. */
  signOut: () => Promise<void>;
  sync: () => Promise<void>;
  /** Aborts any in-flight sync and wipes local video data without signing out. */
  clearLocalData: () => Promise<void>;
}

async function fetchClientSession(): Promise<ClientSessionPayload | null> {
  const response = await fetch("/api/auth/session", {
    method: "GET",
    cache: "no-store",
    credentials: "same-origin",
  });
  if (!response.ok) return null;
  const data = (await response.json()) as ClientSessionPayload | null;
  if (!data || typeof data !== "object") return null;
  return data;
}

/** Auth state, cached video loading, account isolation, and sync lifecycle. */
export function useLikedVideos(): LikedVideosState {
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("loading");
  const [channel, setChannel] = useState<YouTubeChannelProfile | null>(null);
  const [syncState, setSyncState] = useState<SyncState>(INITIAL_SYNC_STATE);

  const accountKeyRef = useRef<string | null>(null);
  const videoCountRef = useRef(0);
  const syncInFlightRef = useRef(false);
  const syncAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const reloadFromDb = useCallback(async () => {
    const cached = await getAllVideos();
    videoCountRef.current = cached.length;
    if (mountedRef.current) {
      setVideos(cached);
    }
    return cached;
  }, []);

  const runSync = useCallback(
    async (accountKey: string | null, respectCooldown: boolean) => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      const controller = new AbortController();
      syncAbortRef.current = controller;

      const hadNoVideosAtStart = videoCountRef.current === 0;
      if (mountedRef.current) {
        setSyncState((prev) => ({
          ...prev,
          status: "syncing",
          isInitialSync: hadNoVideosAtStart,
          fetchedCount: 0,
          errorCode: null,
        }));
      }

      try {
        const result = await syncLikedVideos({
          accountKey,
          respectCooldown,
          signal: controller.signal,
          onProgress: (count) => {
            if (mountedRef.current && !controller.signal.aborted) {
              setSyncState((prev) => ({ ...prev, fetchedCount: count }));
            }
          },
          // Reload on page 0 (clears skeleton immediately) and every 10 pages during
          // initial sync so searching mid-sync gets progressive matches without 80 full reads.
          onPageSynced: (pageIndex) => {
            if (
              hadNoVideosAtStart &&
              (pageIndex === 0 || (pageIndex + 1) % 10 === 0) &&
              !controller.signal.aborted
            ) {
              void reloadFromDb();
            }
          },
        });

        if (controller.signal.aborted || result.aborted) {
          return;
        }

        if (!result.skipped) {
          await reloadFromDb();
        }
        if (mountedRef.current) {
          setSyncState((prev) => ({
            status: "idle",
            isInitialSync: false,
            fetchedCount: result.fetchedCount,
            lastSyncedAt: result.skipped ? prev.lastSyncedAt : Date.now(),
            errorCode: null,
          }));
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        const errorCode =
          error instanceof SyncError ? error.code : "UNKNOWN";
        if (mountedRef.current) {
          if (errorCode === "AUTH_EXPIRED") {
            setAuthStatus("expired");
            setSyncState((prev) => ({
              ...prev,
              status: "idle",
              isInitialSync: false,
              errorCode: null,
            }));
          } else {
            setSyncState((prev) => ({
              ...prev,
              status: "error",
              isInitialSync: false,
              errorCode,
            }));
          }
        }
      } finally {
        if (syncAbortRef.current === controller) {
          syncAbortRef.current = null;
        }
        syncInFlightRef.current = false;
      }
    },
    [reloadFromDb],
  );

  useEffect(() => {
    mountedRef.current = true;

    let cancelled = false;

    const initialize = async () => {
      // Load cached videos first so search is available immediately.
      try {
        await reloadFromDb();
      } catch {
        // Keep empty state gracefully if IndexedDB is unavailable
      }

      let session: ClientSessionPayload | null = null;
      try {
        session = await fetchClientSession();
      } catch {
        // Offline: keep cached videos searchable without blocking UI
        if (!cancelled && mountedRef.current) {
          setAuthStatus("unauthenticated");
        }
        return;
      }

      if (cancelled || !mountedRef.current) return;

      if (session?.error === "RefreshTokenError") {
        accountKeyRef.current = session.accountKey ?? null;
        setChannel(session.channel ?? null);
        setAuthStatus("expired");
        return;
      }

      if (!session?.accountKey) {
        accountKeyRef.current = null;
        setChannel(null);
        setAuthStatus("unauthenticated");
        return;
      }

      accountKeyRef.current = session.accountKey;
      setChannel(session.channel ?? null);
      setAuthStatus("authenticated");

      // Account isolation: wipe local videos immediately if a different account signed in.
      try {
        const { wiped } = await reconcileAccount(session.accountKey);
        if (wiped && !cancelled && mountedRef.current) {
          videoCountRef.current = 0;
          setVideos([]);
        }
      } catch {
        // Proceed gracefully if IndexedDB is unavailable
      }

      if (!cancelled && mountedRef.current) {
        void runSync(session.accountKey, true);
      }
    };

    void initialize();

    return () => {
      cancelled = true;
      mountedRef.current = false;
      syncAbortRef.current?.abort();
    };
  }, [reloadFromDb, runSync]);

  const signIn = useCallback(() => {
    void authSignIn("google");
  }, []);

  const switchAccount = useCallback(() => {
    void authSignIn("google", undefined, {
      prompt: "select_account consent",
    });
  }, []);

  const signOut = useCallback(async () => {
    // Abort any in-flight sync first so late pages cannot write back after wipe.
    syncAbortRef.current?.abort();
    videoCountRef.current = 0;
    accountKeyRef.current = null;
    setVideos([]);
    setChannel(null);
    setAuthStatus("unauthenticated");
    setSyncState(INITIAL_SYNC_STATE);
    try {
      await clearVideos();
    } finally {
      await authSignOut({ redirect: false });
    }
  }, []);

  const sync = useCallback(async () => {
    await runSync(accountKeyRef.current, false);
  }, [runSync]);

  const clearLocalData = useCallback(async () => {
    syncAbortRef.current?.abort();
    await clearVideos();
    videoCountRef.current = 0;
    setVideos([]);
    setSyncState(INITIAL_SYNC_STATE);
  }, []);

  return {
    videos,
    authStatus,
    channel,
    syncState,
    signIn,
    switchAccount,
    signOut,
    sync,
    clearLocalData,
  };
}
