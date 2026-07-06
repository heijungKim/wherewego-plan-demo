import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // Judging-only build: send "/" straight to /plan with a real HTTP redirect.
  // Doing this in middleware (rather than calling redirect() from a static
  // root page component) avoids a Next.js static-optimization edge case where
  // a fully static page's redirect() never sets a Location header for
  // non-JS/initial HTML requests.
  if (request.nextUrl.pathname === "/") {
    return NextResponse.redirect(new URL("/plan", request.url));
  }

  let response = NextResponse.next({ request: { headers: request.headers } });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          response = NextResponse.next({ request: { headers: request.headers } });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    }
  );

  // getSession() only reads the cookie locally without checking whether the
  // session is still valid server-side — a session whose user was deleted
  // (e.g. after a db reset) still comes back "truthy". getUser() actually
  // asks the Supabase Auth server, so it's the only one of the two that
  // reflects reality; using getSession() here caused a stale-but-present
  // cookie to make middleware redirect signed-out-looking users straight
  // back from /login to /home, trapping them.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtected =
    // /plan is deliberately left out here — this is a judging-only build that
    // exposes 계획짜기 without requiring a login.
    pathname.startsWith("/home") ||
    pathname.startsWith("/course") ||
    pathname.startsWith("/trips") ||
    pathname.startsWith("/mypage") ||
    pathname.startsWith("/search") ||
    pathname.startsWith("/request") ||
    pathname.startsWith("/inquiries");
  const isLoginPage = pathname.startsWith("/login");

  if (!user && isProtected) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (user && isLoginPage) {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/home/:path*",
    "/course/:path*",
    "/trips/:path*",
    "/plan/:path*",
    "/mypage/:path*",
    "/search/:path*",
    "/request/:path*",
    "/inquiries/:path*",
    "/subscribe/:path*",
    "/premium/:path*",
    "/ai-planner/:path*",
    "/admin/:path*",
    "/login",
    "/",
  ],
};
