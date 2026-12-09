import { NextResponse } from "next/server";

// Must match SESSION_COOKIE_NAME in api/src/session.js.
const SESSION_COOKIE_NAME = "mealplanner.sid";

// Pages that need a signed-in user go to the login page when there is no session cookie.
// This only checks that the cookie exists, not that the session is still valid:
// the API's requireAuth is the real lock.
export function proxy(request) {
  if (request.cookies.has(SESSION_COOKIE_NAME)) {
    return NextResponse.next();
  }
  const { pathname, search } = request.nextUrl;
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/recipes/new", "/recipes/:id/edit"],
};
