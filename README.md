<h1>
  <img src="./public/icon.svg" alt="LikeSeek icon" width="32" height="32" align="absmiddle" />
  &nbsp;LikeSeek
</h1>

English | [日本語](./README.ja.md)

**Find the YouTube videos you liked. Nothing more.**

A local-first PWA to search the YouTube videos you have liked.

---

## Features

- **Fast Local Search** — Searches run entirely in the browser with zero network requests, supporting multi-keyword AND and Unicode NFKC normalization.
- **Full Liked Library** — Retrieves up to ~5,000 liked videos via the YouTube Data API `LL` playlist.
- **Local-First, No Cloud DB** — Video metadata is stored only in your browser's IndexedDB.

## Tech Stack

- **Framework**: Next.js 16 (App Router / Turbopack), React 19, TypeScript
- **Styling**: Tailwind CSS v4, `lucide-react`
- **Auth**: Auth.js (`next-auth` v5) + Google OAuth 2.0
- **Local Storage**: Dexie.js (IndexedDB)
- **API**: YouTube Data API v3 (`playlistItems.list`, `channels.list`)
- **Testing**: Vitest, `fake-indexeddb`

## Local Setup

### Prerequisites

- Node.js 20.9+ and `pnpm`
- A Google Cloud project with **YouTube Data API v3** enabled and a Web Application OAuth 2.0 Client

### Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your credentials:

   ```bash
   cp .env.example .env.local
   ```

   ```env
   AUTH_SECRET=<32-byte random base64 string>
   AUTH_GOOGLE_ID=<your Google OAuth Client ID>
   AUTH_GOOGLE_SECRET=<your Google OAuth Client Secret>
   ```

   Register the authorized redirect URI in Google Cloud Console:

   ```text
   http://localhost:3000/api/auth/callback/google
   ```

3. Start the development server:

   ```bash
   pnpm dev
   ```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start development server (Turbopack) |
| `pnpm typecheck` | Run TypeScript type check |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run unit tests (Vitest) |
| `pnpm build` | Build for production |
