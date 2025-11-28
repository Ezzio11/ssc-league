/**
 * DEPRECATED: Middleware pattern has been replaced by route handlers.
 * 
 * Auth session refresh is now handled by: app/api/auth/callback/route.ts
 * This file is kept as a no-op to avoid Next.js errors. You may safely delete it.
 */

import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  // This middleware is no longer used. Auth is handled via route handlers.
  return NextResponse.next();
}

export const config = {
  matcher: [], // Empty matcher means this middleware does nothing
};



