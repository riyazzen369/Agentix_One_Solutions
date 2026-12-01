import type { NextRequest } from "next/server";

/** Same-origin guard for state-changing requests (cookies are also SameSite=Strict where used). */
export function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
