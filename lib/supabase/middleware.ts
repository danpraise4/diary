import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;

  const path = request.nextUrl.pathname;
  const isAuthPage = path === "/login" || path === "/signup";
  const isAuthCallback = path === "/auth/callback";
  const isMfaPage = path === "/auth/mfa";
  const isPwaAsset =
    path === "/sw.js" ||
    path === "/manifest.webmanifest" ||
    path.startsWith("/icons/");
  const isPublicAuth = isAuthPage || isAuthCallback || isMfaPage || isPwaAsset;

  if (!user && !isPublicAuth) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  let needsMfa = false;
  if (user && !isAuthCallback) {
    try {
      const { data: aal } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      needsMfa = !!(
        aal &&
        aal.currentLevel === "aal1" &&
        aal.nextLevel === "aal2"
      );
    } catch {
      needsMfa = false;
    }
  }

  if (user && needsMfa && !isMfaPage && !isAuthCallback) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/mfa";
    return NextResponse.redirect(url);
  }

  if (user && isAuthPage && !needsMfa) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  if (user && isMfaPage && !needsMfa) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
