import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isRole } from "@/lib/roles";
import { canOpen, home } from "@/lib/permissions";

const publicPaths = ["/login", "/denied", "/auth/callback", "/auth/signout"];

function nextResponse(request: NextRequest, path: string) {
  const headers = new Headers(request.headers);
  headers.set("x-pathname", path);
  return NextResponse.next({ request: { headers } });
}

function copySession(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach(cookie => to.cookies.set(cookie));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(header);
    if (value) to.headers.set(header, value);
  }
  return to;
}

function redirectTo(request: NextRequest, path: string, from: NextResponse) {
  return copySession(from, NextResponse.redirect(new URL(path, request.url)));
}

export async function updateSession(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/(.)\/$/, "$1") || "/";
  let supabaseResponse = nextResponse(request, path);
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = nextResponse(request, path);
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value),
          );
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);
  const isPublic = publicPaths.includes(path);

  if (!signedIn) {
    if (isPublic) return supabaseResponse;
    return redirectTo(request, "/login", supabaseResponse);
  }

  const { data: roleValue } = await supabase.rpc("my_role");
  const role = isRole(roleValue) ? roleValue : null;

  if (!role) {
    if (path === "/denied" || path === "/auth/signout") return supabaseResponse;
    await supabase.auth.signOut();
    return redirectTo(request, "/denied", supabaseResponse);
  }

  if (path === "/login" || path === "/denied") {
    return redirectTo(request, home(role), supabaseResponse);
  }

  if (!isPublic && !canOpen(role, path)) {
    return redirectTo(request, home(role), supabaseResponse);
  }

  return supabaseResponse;
}
