import type { Locale, SortOrder, SyncErrorCode } from "@/types/video";

const LOCALE_STORAGE_KEY = "likeseek.locale";
const LOCALE_CHANGE_EVENT = "likeseek:locale-change";

export const LOCALE_OPTIONS: readonly { code: Locale; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ja", label: "JA" },
];

export interface PrivacyPolicySection {
  heading: string;
  body: string;
}

export interface Messages {
  appName: string;
  taglineLines: readonly [string, string];
  searchPlaceholder: string;
  searchClearLabel: string;
  resultCount: (count: number) => string;
  noResults: string;
  sortLabel: string;
  sortOptions: Record<SortOrder, string>;
  signInWithGoogle: string;
  signOut: string;
  switchAccount: string;
  manageGoogleAccount: string;
  reauthenticate: string;
  syncNow: string;
  syncingLabel: string;
  accountMenuLabel: string;
  clearLocalData: string;
  clearLocalDataConfirm: string;
  authExpiredMessage: string;
  syncErrors: Record<SyncErrorCode, string>;
  languageToggleLabel: string;
  languageLabel: string;
  openOnYouTube: (title: string) => string;
  footer: {
    privacyPolicy: string;
  };
  privacy: {
    title: string;
    lastUpdated: string;
    backToApp: string;
    intro: string;
    sections: readonly PrivacyPolicySection[];
    googlePrivacyLabel: string;
    googleApiUserDataPolicyLabel: string;
    youtubeTermsLabel: string;
    googleSecurityLabel: string;
    contactLabel: string;
  };
}

export const MESSAGES: Record<Locale, Messages> = {
  en: {
    appName: "LikeSeek",
    taglineLines: ["Find the YouTube videos", "you liked before"],
    searchPlaceholder: "Search by title or channel...",
    searchClearLabel: "Clear search",
    resultCount: (count) => (count === 1 ? "1 video" : `${count} videos`),
    noResults: "No videos found",
    sortLabel: "Sort order",
    sortOptions: {
      default: "Recently liked",
      publishedDesc: "Published: Newest",
      publishedAsc: "Published: Oldest",
    },
    signInWithGoogle: "Sign in with Google",
    signOut: "Sign out",
    switchAccount: "Switch account",
    manageGoogleAccount: "Manage your Google Account",
    reauthenticate: "Sign in again",
    syncNow: "Refresh",
    syncingLabel: "Refreshing",
    accountMenuLabel: "Account",
    clearLocalData: "Clear cache",
    clearLocalDataConfirm: "Clear all cached videos on this device?",
    authExpiredMessage:
      "Session expired. Sign in again to sync new liked videos.",
    syncErrors: {
      AUTH_EXPIRED: "Session expired. Sign in again to sync.",
      QUOTA_EXCEEDED: "YouTube API quota reached. Try again later.",
      NETWORK_ERROR: "Offline or network error.",
      UNKNOWN: "Sync failed. Please try again.",
    },
    languageToggleLabel: "Switch language",
    languageLabel: "Language",
    openOnYouTube: (title) => `Open ${title} on YouTube`,
    footer: {
      privacyPolicy: "Privacy Policy",
    },
    privacy: {
      title: "Privacy Policy",
      lastUpdated: "Last updated: December 14, 2026",
      backToApp: "Back to LikeSeek",
      intro:
        "LikeSeek lets you search videos you have liked on YouTube. This policy explains what information we access, how it is used, and how you can remove it.",
      sections: [
        {
          heading: "Information We Access",
          body: "When you sign in with Google, LikeSeek requests read-only access to your YouTube account to retrieve your liked videos (title, channel name, thumbnail, and publication date) and your basic YouTube profile (channel name, handle, and profile picture) for display in the app.",
        },
        {
          heading: "How We Use & Store Information",
          body: "This information is used solely to display and search your liked videos on your device. Your video list is saved only in your browser and is never stored on our servers. We do not sell, rent, share, or use your data for advertising, analytics, or AI/machine learning training, and no human reviews your data.",
        },
        {
          heading: "Data Refresh & Deletion",
          body: "Saved video data is refreshed automatically at least every 7 days, and videos you have unliked or that are no longer available are removed. Signing out or selecting Clear cache immediately deletes all saved video data from your device. You can also revoke LikeSeek's access at any time from your Google Security Settings.",
        },
        {
          heading: "YouTube & Google Policies",
          body: "LikeSeek uses YouTube API Services. By using LikeSeek, you agree to the YouTube Terms of Service and the Google Privacy Policy. LikeSeek's use and transfer of information received from Google APIs to any other app adheres to the Google API Services User Data Policy, including the Limited Use requirements.",
        },
        {
          heading: "Contact",
          body: "If you have questions or requests regarding privacy, please reach out via GitHub Issues using the link below.",
        },
      ],
      googlePrivacyLabel: "Google Privacy Policy",
      googleApiUserDataPolicyLabel: "Google API Services User Data Policy",
      youtubeTermsLabel: "YouTube Terms of Service",
      googleSecurityLabel: "Google Security Settings (Revoke Access)",
      contactLabel: "Contact (GitHub Issues)",
    },
  },
  ja: {
    appName: "LikeSeek",
    taglineLines: ["過去にいいねした", "YouTube動画を探す"],
    searchPlaceholder: "タイトル・チャンネル名で検索...",
    searchClearLabel: "検索をクリア",
    resultCount: (count) => `${count}件`,
    noResults: "該当する動画が見つかりません",
    sortLabel: "並び順",
    sortOptions: {
      default: "いいねした順",
      publishedDesc: "公開日が新しい順",
      publishedAsc: "公開日が古い順",
    },
    signInWithGoogle: "Google でログイン",
    signOut: "ログアウト",
    switchAccount: "アカウントを切り替える",
    manageGoogleAccount: "Google アカウントを管理",
    reauthenticate: "再ログイン",
    syncNow: "更新",
    syncingLabel: "更新中",
    accountMenuLabel: "アカウント",
    clearLocalData: "キャッシュ削除",
    clearLocalDataConfirm: "この端末に保存されたキャッシュを削除しますか？",
    authExpiredMessage:
      "認証の有効期限が切れました。再ログインすると最新の動画を同期できます。",
    syncErrors: {
      AUTH_EXPIRED: "認証の有効期限が切れました。再ログインしてください。",
      QUOTA_EXCEEDED:
        "YouTube API の上限に達しました。時間をおいて再試行してください。",
      NETWORK_ERROR: "通信エラーです。接続を確認してください。",
      UNKNOWN: "同期に失敗しました。時間をおいて再試行してください。",
    },
    languageToggleLabel: "言語を切り替え",
    languageLabel: "言語",
    openOnYouTube: (title) => `${title} を YouTube で開く`,
    footer: {
      privacyPolicy: "プライバシーポリシー",
    },
    privacy: {
      title: "プライバシーポリシー",
      lastUpdated: "最終更新日: 2026年12月14日",
      backToApp: "LikeSeek に戻る",
      intro:
        "LikeSeek は、YouTube で高評価した動画を検索するためのアプリです。本ポリシーでは、取得する情報、利用目的、削除方法について説明します。",
      sections: [
        {
          heading: "取得する情報",
          body: "Google アカウントでログインすると、YouTube の読み取り専用権限を使用して、高評価した動画の情報（タイトル・チャンネル名・サムネイル・公開日）およびアプリ内の表示に必要なチャンネル情報（チャンネル名・ハンドル・プロフィール画像）を取得します。",
        },
        {
          heading: "利用目的と保存方法",
          body: "取得した情報は、お使いの端末上で高評価動画を表示・検索するためだけに使用します。動画一覧はお使いのブラウザ内にのみ保存され、サーバーには保存されません。データの販売、第三者への提供、広告・分析・AI 学習への利用、および人手による閲覧は一切行いません。",
        },
        {
          heading: "データの更新と削除",
          body: "端末内に保存された動画情報は少なくとも 7 日ごとに自動更新され、高評価を解除した動画や非公開になった動画は削除されます。ログアウトまたは「キャッシュ削除」を実行すると、端末内の動画データは即座に消去されます。また、Google セキュリティ設定からいつでも本アプリのアクセス権限を取り消せます。",
        },
        {
          heading: "YouTube・Google の規約への準拠",
          body: "LikeSeek は YouTube API サービスを利用しています。本アプリを利用することで、YouTube 利用規約および Google プライバシーポリシーに同意したものとみなされます。Google API から受け取った情報の利用および他アプリへの転送は、制限付き使用の要件を含め、Google API Services User Data Policy に準拠します。",
        },
        {
          heading: "お問い合わせ",
          body: "プライバシーに関するご質問やご要望は、以下の GitHub Issues よりお問い合わせください。",
        },
      ],
      googlePrivacyLabel: "Google プライバシーポリシー",
      googleApiUserDataPolicyLabel: "Google API Services User Data Policy",
      youtubeTermsLabel: "YouTube 利用規約",
      googleSecurityLabel: "Google セキュリティ設定（アクセス権限の取り消し）",
      contactLabel: "お問い合わせ（GitHub Issues）",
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

const DATE_FORMATTERS: Record<Locale, Intl.DateTimeFormat> = {
  en: new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }),
  ja: new Intl.DateTimeFormat("ja-JP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }),
};

export function formatPublishedDate(iso: string, locale: Locale): string {
  if (!iso) return "";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  return DATE_FORMATTERS[locale].format(ts);
}
