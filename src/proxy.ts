import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * HTTP Basic Auth gate. Activates only when STUDIO_PASSWORD is set so dev stays open.
 * STUDIO_USER defaults to "heather".
 */
export function proxy(request: NextRequest): NextResponse {
  const password = process.env.STUDIO_PASSWORD;
  if (!password) return NextResponse.next();

  const user = process.env.STUDIO_USER ?? "heather";
  const header = request.headers.get("authorization") ?? "";

  if (header.startsWith("Basic ")) {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const [u, p] = decoded.split(":");
    if (u === user && p === password) return NextResponse.next();
  }

  return new NextResponse("Authentication required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Content Studio"' },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
