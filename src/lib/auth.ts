/**
 * Server-side Auth.js (next-auth v5) Google OAuth 2.0 configuration & token refresh.
 * TODO(opus-5.5): Configure Google provider with `youtube.readonly` scope,
 * `access_type: "offline"`, encrypted httpOnly session cookies, and automatic
 * access token refresh without ever exposing tokens to client JS.
 */

export const YOUTUBE_READONLY_SCOPE =
  "https://www.googleapis.com/auth/youtube.readonly";
