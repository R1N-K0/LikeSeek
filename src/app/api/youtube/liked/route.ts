import { NextRequest, NextResponse } from "next/server";
import {
  getServerAccessToken,
  type RefreshedSessionCookie,
} from "@/lib/auth";
import {
  fetchLikedVideosPage,
  isValidPageToken,
  YouTubeApiError,
} from "@/lib/youtube";

export const dynamic = "force-dynamic";

const SESSION_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

function attachSessionCookie(
  response: NextResponse,
  cookie?: RefreshedSessionCookie,
): NextResponse {
  if (!cookie) return response;
  response.cookies.set(cookie.name, cookie.value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: cookie.secure,
    maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
  });
  return response;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  // Reject cross-site top-level navigations/subresources before touching auth or YouTube quota.
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return NextResponse.json(
      { error: "FORBIDDEN" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawPageToken = request.nextUrl.searchParams.get("pageToken");
  const pageToken =
    rawPageToken !== null && rawPageToken.length > 0 ? rawPageToken : undefined;

  if (pageToken !== undefined && !isValidPageToken(pageToken)) {
    return NextResponse.json(
      { error: "INVALID_PAGE_TOKEN" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const tokenResult = await getServerAccessToken(request);
  if (tokenResult.status !== "ok") {
    const response = NextResponse.json(
      { error: "AUTH_EXPIRED" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
    return attachSessionCookie(response, tokenResult.refreshedCookie);
  }

  try {
    const page = await fetchLikedVideosPage(tokenResult.accessToken, pageToken);
    const response = NextResponse.json(page, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
    return attachSessionCookie(response, tokenResult.refreshedCookie);
  } catch (error) {
    if (error instanceof YouTubeApiError) {
      const response = NextResponse.json(
        { error: error.code },
        { status: error.httpStatus, headers: { "Cache-Control": "no-store" } },
      );
      return attachSessionCookie(response, tokenResult.refreshedCookie);
    }

    const response = NextResponse.json(
      { error: "UNKNOWN" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
    return attachSessionCookie(response, tokenResult.refreshedCookie);
  }
}
