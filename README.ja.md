<h1>
  <img src="./public/icon.svg" alt="LikeSeek アイコン" width="32" height="32" align="absmiddle" />
  &nbsp;LikeSeek
</h1>

[English](./README.md) | 日本語

**過去にいいねしたYouTube動画を最速で探す。それだけ。**

YouTubeで過去に高評価した動画を検索できるローカルファーストPWAです。

---

## 主な特徴

- **高速ローカル検索** — 検索はすべてブラウザ内で完結（通信ゼロ）。複数キーワード AND、全角/半角の正規化（NFKC）に対応。
- **高評価リストを幅広く取得** — YouTube Data API の `LL` プレイリスト経由で最大約 5,000 件を取得。
- **ローカル完結・クラウド DB 不要** — 動画メタデータはすべて端末の IndexedDB にのみ保存します。

## 技術スタック

- **フレームワーク**: Next.js 16 (App Router / Turbopack), React 19, TypeScript
- **スタイリング**: Tailwind CSS v4, `lucide-react`
- **認証**: Auth.js (`next-auth` v5) + Google OAuth 2.0
- **ローカル DB**: Dexie.js (IndexedDB)
- **API**: YouTube Data API v3 (`playlistItems.list`, `channels.list`)
- **テスト**: Vitest, `fake-indexeddb`

## ローカルセットアップ

### 前提条件

- Node.js 20.9 以上、`pnpm`
- **YouTube Data API v3** を有効化し、ウェブアプリケーション用 OAuth 2.0 クライアントを作成した Google Cloud プロジェクト

### セットアップ

1. 依存パッケージをインストール:

   ```bash
   pnpm install
   ```

2. `.env.example` をコピーして `.env.local` を作成し、認証情報を設定:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   AUTH_SECRET=<32バイトのランダムなbase64文字列>
   AUTH_GOOGLE_ID=<Google OAuth クライアント ID>
   AUTH_GOOGLE_SECRET=<Google OAuth クライアント シークレット>
   ```

   Google Cloud Console の「承認済みのリダイレクト URI」に以下を登録:

   ```text
   http://localhost:3000/api/auth/callback/google
   ```

3. 開発サーバーを起動:

   ```bash
   pnpm dev
   ```

## スクリプト一覧

| コマンド | 内容 |
| --- | --- |
| `pnpm dev` | 開発サーバー起動 (Turbopack) |
| `pnpm typecheck` | TypeScript 型チェック |
| `pnpm lint` | ESLint チェック |
| `pnpm test` | 単体テスト実行 (Vitest) |
| `pnpm build` | 本番ビルド |
