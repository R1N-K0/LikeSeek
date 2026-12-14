import type { NextRequest } from "next/server";
import { handlers } from "@/lib/auth";

export const dynamic = "force-dynamic";

function withNoStore(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export async function GET(request: NextRequest): Promise<Response> {
  return withNoStore(await handlers.GET(request));
}

export async function POST(request: NextRequest): Promise<Response> {
  return withNoStore(await handlers.POST(request));
}
