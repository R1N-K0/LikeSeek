import type { Locale, SyncErrorCode } from "@/types/video";

const LOCALE_STORAGE_KEY = "likeseek.locale";
const LOCALE_CHANGE_EVENT = "likeseek:locale-change";

export interface Messages {
  appName: string;
  tagline: string;
  searchPlaceholder: string;
  searchClearLabel: string;
  searchHint: string;
  resultCount: (count: number) => string;
  noResults: string;
  signInWithGoogle: string;
  signInPrompt: string;
  signOut: string;
  reauthenticate: string;
  syncNow: string;
  syncing: string;
  initialSyncing: (fetchedCount: number) => string;
  cachedCount: (count: number) => string;
  clearLocalData: string;
  clearLocalDataConfirm: string;
  authExpiredMessage: string;
  syncErrors: Record<SyncErrorCode, string>;
  languageToggleLabel: string;
  openOnYouTube: (title: string) => string;
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    appName: "LikeSeek",
    tagline: "Find the videos you liked.",
    searchPlaceholder: "Search by title or channel...",
    searchClearLabel: "Clear search",
    searchHint: "Type keywords to search your liked videos locally.",
    resultCount: (count) => (count === 1 ? "1 video" : `${count} videos`),
    noResults: "No videos found",
    signInWithGoogle: "Sign in with Google",
    signInPrompt: "Sign in with Google to sync your liked YouTube videos.",
    signOut: "Sign out",
    reauthenticate: "Sign in again",
    syncNow: "Sync",
    syncing: "Syncing...",
    initialSyncing: (fetchedCount) =>
      fetchedCount > 0
        ? `Syncing liked videos (${fetchedCount})...`
        : "Syncing liked videos...",
    cachedCount: (count) => `${count.toLocaleString("en-US")} cached`,
    clearLocalData: "Clear cache",
    clearLocalDataConfirm: "Clear all locally cached videos on this device?",
    authExpiredMessage:
      "Session expired. Cached videos remain searchable. Sign in again to sync.",
    syncErrors: {
      AUTH_EXPIRED: "Session expired. Sign in again to sync.",
      QUOTA_EXCEEDED: "YouTube API quota reached. Try again later.",
      NETWORK_ERROR: "Offline or network error. Using cached videos.",
      UNKNOWN: "Sync failed. Existing cached videos remain available.",
    },
    languageToggleLabel: "Switch language",
    openOnYouTube: (title) => `Open ${title} on YouTube`,
  },
  ja: {
    appName: "LikeSeek",
    tagline: "高評価した動画を、すぐ探す。",
    searchPlaceholder: "タイトル・チャンネル名で検索...",
    searchClearLabel: "検索をクリア",
    searchHint: "キーワードを入力するとローカルから即座に検索します。",
    resultCount: (count) => `${count}件`,
    noResults: "該当する動画が見つかりません",
    signInWithGoogle: "Google でログイン",
    signInPrompt: "Google でログインして高評価した動画を同期します。",
    signOut: "ログアウト",
    reauthenticate: "再ログイン",
    syncNow: "同期",
    syncing: "同期中...",
    initialSyncing: (fetchedCount) =>
      fetchedCount > 0
        ? `高評価動画を同期中 (${fetchedCount}件)...`
        : "高評価動画を同期中...",
    cachedCount: (count) => `${count.toLocaleString("ja-JP")}件保存済み`,
    clearLocalData: "キャッシュ削除",
    clearLocalDataConfirm: "この端末に保存された動画キャッシュをすべて削除しますか？",
    authExpiredMessage:
      "認証の有効期限が切れました。保存済み動画の検索は引き続き利用できます。",
    syncErrors: {
      AUTH_EXPIRED: "認証の有効期限が切れました。再ログインしてください。",
      QUOTA_EXCEEDED: "YouTube API の上限に達しました。時間をおいて再試行してください。",
      NETWORK_ERROR: "通信エラーです。保存済みキャッシュで検索できます。",
      UNKNOWN: "同期に失敗しました。保存済みキャッシュはそのまま利用できます。",
    },
    languageToggleLabel: "言語を切り替え",
    openOnYouTube: (title) => `${title} を YouTube で開く`,
  },
};

export function detectLocaleFromLanguages(
  languages?: readonly string[] | null,
): Locale {
  if (!languages || languages.length === 0) return "en";
  for (const lang of languages) {
    if (lang.toLowerCase().startsWith("ja")) return "ja";
  }
  return "en";
}

export function getStoredLocale(): Locale | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    return value === "en" || value === "ja" ? value : null;
  } catch {
    return null;
  }
}

export function setStoredLocale(locale: Locale): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage quota or private mode restrictions
  }
  window.dispatchEvent(new Event(LOCALE_CHANGE_EVENT));
}

export function subscribeLocale(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(LOCALE_CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(LOCALE_CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function resolveInitialLocale(): Locale {
  const stored = getStoredLocale();
  if (stored) return stored;
  if (typeof navigator === "undefined") return "en";
  const langs =
    navigator.languages && navigator.languages.length > 0
      ? navigator.languages
      : navigator.language
        ? [navigator.language]
        : [];
  return detectLocaleFromLanguages(langs);
}

/** Formats YouTube ISO 8601 duration (e.g. "PT1H2M5S" -> "1:02:05", "PT4M9S" -> "4:09"). */
export function formatDuration(iso?: string): string | null {
  if (!iso) return null;
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso);
  if (!match) return null;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  if (hours === 0 && minutes === 0 && seconds === 0) return null;

  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${minutes}:${pad(seconds)}`;
}

export function formatPublishedDate(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ja" ? "ja-JP" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
