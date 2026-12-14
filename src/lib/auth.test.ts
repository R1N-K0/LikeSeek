import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deriveAccountKey,
  isAccessTokenFresh,
  refreshGoogleAccessToken,
} from "./auth";

describe("deriveAccountKey", () => {
  it("produces a deterministic opaque hash without exposing the raw ID", () => {
    const rawId = "108234567890123456789";
    const key1 = deriveAccountKey(rawId, "test-secret");
    const key2 = deriveAccountKey(rawId, "test-secret");
    const otherAccount = deriveAccountKey("999999999999999999999", "test-secret");
    const otherSecret = deriveAccountKey(rawId, "different-secret");

    expect(key1).toBe(key2);
    expect(key1).not.toContain(rawId);
    expect(key1).toMatch(/^[0-9a-f]{64}$/);
    expect(key1).not.toBe(otherAccount);
    expect(key1).not.toBe(otherSecret);
  });
});

describe("isAccessTokenFresh", () => {
  it("returns true when token expires more than 60s in the future", () => {
    const now = 1_000_000;
    expect(
      isAccessTokenFresh(
        { accessToken: "tok", expiresAt: now + 61_000 },
        now,
      ),
    ).toBe(true);
  });

  it("returns false inside the 60s buffer, when missing, or when errored", () => {
    const now = 1_000_000;
    expect(
      isAccessTokenFresh(
        { accessToken: "tok", expiresAt: now + 30_000 },
        now,
      ),
    ).toBe(false);
    expect(
      isAccessTokenFresh(
        {
          accessToken: "tok",
          expiresAt: now + 300_000,
          error: "RefreshTokenError",
        },
        now,
      ),
    ).toBe(false);
    expect(isAccessTokenFresh({ expiresAt: now + 300_000 }, now)).toBe(false);
  });
});

describe("refreshGoogleAccessToken", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.AUTH_GOOGLE_ID = "client-id";
    process.env.AUTH_GOOGLE_SECRET = "client-secret";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("refreshes access token and preserves existing refresh token when omitted", async () => {
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ access_token: "new-access", expires_in: 3600 }),
        { status: 200 },
      ),
    );

    const updated = await refreshGoogleAccessToken(
      { accountKey: "acct-1", refreshToken: "old-refresh" },
      mockFetch,
    );

    expect(updated.error).toBeUndefined();
    expect(updated.accountKey).toBe("acct-1");
    expect(updated.accessToken).toBe("new-access");
    expect(updated.refreshToken).toBe("old-refresh");
    expect(typeof updated.expiresAt).toBe("number");
  });

  it("marks RefreshTokenError and drops accessToken when Google rejects refresh", async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ error: "invalid_grant" }), { status: 400 }));

    const updated = await refreshGoogleAccessToken(
      {
        accountKey: "acct-1",
        accessToken: "stale-access",
        refreshToken: "expired-refresh",
      },
      mockFetch,
    );

    expect(updated.error).toBe("RefreshTokenError");
    expect(updated.accessToken).toBeUndefined();
    expect(updated.accountKey).toBe("acct-1");
  });

  it("marks RefreshTokenError immediately when no refreshToken is stored", async () => {
    const updated = await refreshGoogleAccessToken({ accountKey: "acct-1" });
    expect(updated.error).toBe("RefreshTokenError");
    expect(updated.accessToken).toBeUndefined();
  });
});
