import { NextResponse, type NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/proxy";

const blockedHost = "raduyka-flowers.layero.app";
const sessionPaths = ["/account", "/update-password", "/api/bonus", "/api/reminders", "/api/push"];

function isBlockedHost(value: string | null) {
  return (value ?? "").split(",").some((host) =>
    host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "") === blockedHost
  );
}

export async function proxy(request: NextRequest) {
  const blockLayero =
    isBlockedHost(request.headers.get("host")) ||
    isBlockedHost(request.nextUrl.hostname) ||
    (process.env.VERCEL !== "1" && isBlockedHost(request.headers.get("x-forwarded-host")));

  if (blockLayero) {
    return new NextResponse("Site unavailable.", {
      status: 403,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const pathname = request.nextUrl.pathname;
  if (sessionPaths.some((path) => pathname === path || pathname.startsWith(path + "/"))) {
    return updateSupabaseSession(request);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/:path*"],
};
