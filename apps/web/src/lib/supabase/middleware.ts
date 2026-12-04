import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { Database } from "@/types/database.types";
import {
  getSupabasePublishableKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "./config";

/**
 * Refreshes auth tokens and protects /admin routes.
 * Uses supabase.auth.getUser() to guarantee cryptographic authenticity.
 */
export async function updateSession(request: NextRequest) {
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const hostWithoutPort = rawHost.split(",")[0].trim().split(":")[0];
  const pathname = request.nextUrl.pathname;

  // Canonical host enforcement in production: permanently redirect www.libragems1.com -> libragems1.com
  if (
    process.env.NODE_ENV === "production" &&
    hostWithoutPort.toLowerCase().startsWith("www.") &&
    !pathname.startsWith("/api/")
  ) {
    const canonicalUrl = request.nextUrl.clone();
    canonicalUrl.hostname = hostWithoutPort.replace(/^www\./i, "");
    canonicalUrl.port = "";
    canonicalUrl.protocol = "https:";
    return NextResponse.redirect(canonicalUrl, 301);
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const applyRobotsNoIndex = (response: NextResponse) => {
    if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
      response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    }
    return response;
  };

  // If Supabase credentials are not configured, allow public access
  // and redirect /admin routes to /admin/login with setup notice.
  if (!isSupabaseConfigured()) {
    if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("mode", "unconfigured");
      return applyRobotsNoIndex(NextResponse.redirect(url));
    }
    return applyRobotsNoIndex(supabaseResponse);
  }

  const supabase = createServerClient<Database>(
    getSupabaseUrl(),
    getSupabasePublishableKey(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Authenticate user against Supabase Auth server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protect internal /admin routes
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }

    // Verify admin profile and active status
    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (!profile || !profile.is_active) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.searchParams.set("error", "unauthorized");
      return NextResponse.redirect(url);
    }
  }

  // If already authenticated admin visits /admin/login, redirect to /admin/dashboard
  if (pathname === "/admin/login" && user) {
    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (profile && profile.is_active) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/dashboard";
      return NextResponse.redirect(url);
    }
  }

  return applyRobotsNoIndex(supabaseResponse);
}
