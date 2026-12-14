import type { Locale, SortOrder, SyncErrorCode } from "@/types/video";

const LOCALE_STORAGE_KEY = "likeseek.locale";
const LOCALE_CHANGE_EVENT = "likeseek:locale-change";

export interface PrivacyPolicySection {
  heading: string;
  body: string;
}

export interface Messages {
  appName: string;
  tagline: string;
  searchPlaceholder: string;
  searchClearLabel: string;
  searchHint: string;
  resultCount: (count: number) => string;
  noResults: string;
  sortLabel: string;
  sortOptions: Record<SortOrder, string>;
  showMore: string;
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
  footer: {
    privacyPolicy: string;
    youtubeTerms: string;
    googleSecurity: string;
  };
  privacy: {
    title: string;
    backToApp: string;
    intro: string;
    sections: readonly PrivacyPolicySection[];
    googlePrivacyLabel: string;
    youtubeTermsLabel: string;
    googleSecurityLabel: string;
  };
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
    sortLabel: "Sort order",
    sortOptions: {
      default: "Default",
      publishedDesc: "Published: Newest",
      publishedAsc: "Published: Oldest",
    },
    showMore: "Show more",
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
    footer: {
      privacyPolicy: "Privacy Policy",
      youtubeTerms: "YouTube Terms",
      googleSecurity: "Google Security",
    },
    privacy: {
      title: "Privacy Policy",
      backToApp: "Back to LikeSeek",
      intro:
        "LikeSeek helps you search videos you have liked on YouTube. It is built to store your data locally on your own device and collect as little information as possible.",
      sections: [
        {
          heading: "Data We Access",
          body: "When you sign in with Google, LikeSeek requests read-only access to your YouTube account (youtube.readonly) solely to retrieve the metadata of your liked videos: video ID, title, channel ID, channel name, thumbnail URL, publication date, and duration.",
        },
        {
          heading: "Where Your Data Lives",
          body: "Your liked video metadata is stored exclusively in your browser's local IndexedDB storage. LikeSeek does not operate a cloud database and never stores your video list on its servers. Server routes act strictly as stateless proxies so OAuth tokens remain inside encrypted httpOnly cookies and are never exposed to browser JavaScript.",
        },
        {
          heading: "Data Refresh & Deletion",
          body: "Cached video metadata is periodically refreshed via full synchronization to stay current with YouTube API policies. Signing out immediately destroys your session and wipes all locally cached videos. You can also clear cached data at any time using the Clear cache button, or revoke LikeSeek's access from your Google Security Settings.",
        },
        {
          heading: "Third-Party Services",
          body: "LikeSeek uses YouTube API Services. By using LikeSeek, you are also agreeing to be bound by the YouTube Terms of Service and the Google Privacy Policy.",
        },
      ],
      googlePrivacyLabel: "Google Privacy Policy",
      youtubeTermsLabel: "YouTube Terms of Service",
      googleSecurityLabel: "Google Security Settings (Revoke Access)",
    },
  },
  ja: {
    appName: "LikeSeek",
    tagline: "高評価した動画を、すぐ探す。",
    searchPlaceholder: "タイトル・チャンネル名で検索...",
    searchClearLabel: "検索をクリア",
    searchHint: "キーワードを入力するとローカルから即座に検索します。",
    resultCount: (count) => `${count}件`,
    noResults: "該当する動画が見つかりません",
    sortLabel: "並び順",
    sortOptions: {
      default: "標準",
      publishedDesc: "公開日が新しい順",
      publishedAsc: "公開日が古い順",
    },
    showMore: "もっと見る",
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
    clearLocalDataConfirm:
      "この端末に保存された動画キャッシュをすべて削除しますか？",
    authExpiredMessage:
      "認証の有効期限が切れました。保存済み動画の検索は引き続き利用できます。",
    syncErrors: {
      AUTH_EXPIRED: "認証の有効期限が切れました。再ログインしてください。",
      QUOTA_EXCEEDED:
        "YouTube API の上限に達しました。時間をおいて再試行してください。",
      NETWORK_ERROR: "通信エラーです。保存済みキャッシュで検索できます。",
      UNKNOWN: "同期に失敗しました。保存済みキャッシュはそのまま利用できます。",
    },
    languageToggleLabel: "言語を切り替え",
    openOnYouTube: (title) => `${title} を YouTube で開く`,
    footer: {
      privacyPolicy: "プライバシーポリシー",
      youtubeTerms: "YouTube 利用規約",
      googleSecurity: "Google セキュリティ設定",
    },
    privacy: {
      title: "プライバシーポリシー",
      backToApp: "LikeSeek に戻る",
      intro:
        "LikeSeek は、YouTube で高評価した動画をすばやく検索するためのアプリです。動画データはすべてお使いの端末内にローカル保存し、不要な個人情報を収集しない設計になっています。",
      sections: [
        {
          heading: "アクセスするデータ",
          body: "Google ログイン時、LikeSeek は高評価動画のメタデータ（動画ID・タイトル・チャンネルID・チャンネル名・サムネイルURL・公開日・再生時間）を取得するためだけに、読み取り専用スコープ（youtube.readonly）を要求します。",
        },
        {
          heading: "データの保存場所と保護",
          body: "取得した動画メタデータはすべてお使いのブラウザの IndexedDB にのみ保存されます。LikeSeek はクラウドデータベースを持たず、サーバー上に動画一覧を保存することはありません。OAuth トークンはサーバー側の暗号化 httpOnly Cookie のみで管理され、ブラウザの JavaScript には一切露出しません。",
        },
        {
          heading: "データの更新と削除",
          body: "保存された動画データは YouTube API ポリシーに準拠するため定期的に最新化されます。ログアウトするとセッションが破棄され、端末内の動画キャッシュも即時削除されます。また「キャッシュ削除」ボタンからいつでも削除でき、Google セキュリティ設定からアプリへのアクセス権限を取り消すこともできます。",
        },
        {
          heading: "外部サービスについて",
          body: "LikeSeek は YouTube API サービスを利用しています。本アプリを利用することで、YouTube 利用規約および Google プライバシーポリシーにも同意したものとみなされます。",
        },
      ],
      googlePrivacyLabel: "Google プライバシーポリシー",
      youtubeTermsLabel: "YouTube 利用規約",
      googleSecurityLabel: "Google セキュリティ設定（アクセス権限の取り消し）",
    },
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
