import { createHmac } from "crypto";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { encode, getToken, type JWT } from "next-auth/jwt";
import type { NextRequest } from "next/server";
import type { YouTubeChannelProfile } from "@/types/video";
import { fetchMyYouTubeChannel } from "./youtube";

export const YOUTUBE_READONLY_SCOPE =
  "https://www.googleapis.com/auth/youtube.readonly";

const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const TOKEN_REFRESH_BUFFER_MS = 60_000;
const SECURE_COOKIE_NAME = "__Secure-authjs.session-token";
const PLAIN_COOKIE_NAME = "authjs.session-token";

declare module "next-auth" {
  interface Session {
    accountKey?: string;
    channel?: YouTubeChannelProfile | null;
    error?: "RefreshTokenError";
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accountKey?: string;
    channel?: YouTubeChannelProfile | null;
    channelChecked?: boolean;
    accessToken?: string;
    refreshToken?: string;
    expiresAt?: number;
    error?: "RefreshTokenError";
  }
}

interface GoogleTokenRefreshResponse {
  access_token?: string;
  expires_in?: number;
  refresh_token?: string;
}

export function deriveAccountKey(
  providerAccountId: string,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(`likeseek:google:${providerAccountId}`)
    .digest("hex");
}

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured");
  }
  return secret;
}

export async function refreshGoogleAccessToken(
  token: JWT,
  fetchImpl: typeof fetch = fetch,
): Promise<JWT> {
  if (!token.refreshToken) {
    return {
      accountKey: token.accountKey,
      error: "RefreshTokenError",
    };
  }

  const clientId = process.env.AUTH_GOOGLE_ID;
  const clientSecret = process.env.AUTH_GOOGLE_SECRET;
  if (!clientId || !clientSecret) {
    return {
      accountKey: token.accountKey,
      error: "RefreshTokenError",
    };
  }

  try {
    const response = await fetchImpl(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "refresh_token",
        refresh_token: token.refreshToken,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return {
        accountKey: token.accountKey,
        error: "RefreshTokenError",
      };
    }

    const refreshed = (await response.json()) as GoogleTokenRefreshResponse;
    if (!refreshed.access_token || typeof refreshed.expires_in !== "number") {
      return {
        accountKey: token.accountKey,
        error: "RefreshTokenError",
      };
    }

    return {
      accountKey: token.accountKey,
      channel: token.channel,
      channelChecked: token.channelChecked,
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token ?? token.refreshToken,
      expiresAt: Date.now() + refreshed.expires_in * 1000,
    };
  } catch {
    return {
      accountKey: token.accountKey,
      error: "RefreshTokenError",
    };
  }
}

export function isAccessTokenFresh<
  T extends Pick<JWT, "accessToken" | "expiresAt" | "error">,
>(
  token: T,
  nowMs: number = Date.now(),
): token is T & { accessToken: string; expiresAt: number } {
  return (
    token.error !== "RefreshTokenError" &&
    typeof token.accessToken === "string" &&
    token.accessToken.length > 0 &&
    typeof token.expiresAt === "number" &&
    nowMs < token.expiresAt - TOKEN_REFRESH_BUFFER_MS
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: "jwt" },
  providers: [
    Google({
      authorization: {
        params: {
          scope: `openid ${YOUTUBE_READONLY_SCOPE}`,
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account) {
        const accountKey = account.providerAccountId
          ? deriveAccountKey(account.providerAccountId, getAuthSecret())
          : undefined;
        const expiresAt =
          typeof account.expires_at === "number"
            ? account.expires_at * 1000
            : Date.now() + 3600 * 1000;
        const channel = account.access_token
          ? await fetchMyYouTubeChannel(account.access_token)
          : null;

        // Keep JWT minimal: never store email or raw Google sub.
        return {
          accountKey,
          channel,
          channelChecked: true,
          accessToken: account.access_token,
          refreshToken: account.refresh_token ?? token.refreshToken,
          expiresAt,
        };
      }

      if (token.error === "RefreshTokenError") {
        return {
          accountKey: token.accountKey,
          channel: token.channel,
          channelChecked: token.channelChecked,
          error: "RefreshTokenError",
        };
      }

      if (isAccessTokenFresh(token)) {
        if (!token.channelChecked) {
          const channel = await fetchMyYouTubeChannel(token.accessToken);
          return {
            ...token,
            channel,
            channelChecked: true,
          };
        }
        return token;
      }

      return refreshGoogleAccessToken(token);
    },
    async session({ session, token }) {
      // Never expose OAuth tokens, raw Google ID, or email to browser JS.
      return {
        expires: session.expires,
        accountKey: token.accountKey,
        channel: token.channel ?? null,
        ...(token.error ? { error: token.error } : {}),
      };
    },
  },
});

export interface RefreshedSessionCookie {
  name: string;
  value: string;
  secure: boolean;
}

export type ServerAccessTokenResult =
  | {
      status: "ok";
      accessToken: string;
      refreshedCookie?: RefreshedSessionCookie;
    }
  | {
      status: "unauthenticated" | "expired";
      refreshedCookie?: RefreshedSessionCookie;
    };

/**
 * Server-only helper for `/api/youtube/liked`.
 * Reads the encrypted Auth.js JWT from httpOnly cookies and refreshes it if expired.
 */
export async function getServerAccessToken(
  request: NextRequest,
): Promise<ServerAccessTokenResult> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    return { status: "unauthenticated" };
  }

  const hasSecureCookie = request.cookies.has(SECURE_COOKIE_NAME);
  const hasPlainCookie = request.cookies.has(PLAIN_COOKIE_NAME);
  if (!hasSecureCookie && !hasPlainCookie) {
    return { status: "unauthenticated" };
  }

  const secureCookie = hasSecureCookie;
  const cookieName = secureCookie ? SECURE_COOKIE_NAME : PLAIN_COOKIE_NAME;

  const token = await getToken({
    req: request,
    secret,
    secureCookie,
    cookieName,
  });

  if (!token) {
    return { status: "unauthenticated" };
  }

  if (token.error === "RefreshTokenError") {
    return { status: "expired" };
  }

  if (isAccessTokenFresh(token)) {
    return { status: "ok", accessToken: token.accessToken };
  }

  const refreshed = await refreshGoogleAccessToken(token);
  const encoded = await encode({
    token: refreshed,
    secret,
    salt: cookieName,
  });
  const refreshedCookie: RefreshedSessionCookie = {
    name: cookieName,
    value: encoded,
    secure: secureCookie,
  };

  if (refreshed.error === "RefreshTokenError" || !refreshed.accessToken) {
    return { status: "expired", refreshedCookie };
  }

  return {
    status: "ok",
    accessToken: refreshed.accessToken,
    refreshedCookie,
  };
}
