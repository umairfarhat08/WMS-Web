import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isRole } from "@/lib/roles";
import { home } from "@/lib/permissions";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const authError = url.searchParams.get("error");
  const authErrorDescription = url.searchParams.get("error_description") ?? "";
  const supabase = await createClient();

  if (authError === "access_denied" || /access denied/i.test(authErrorDescription)) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/denied", url.origin));
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const { data: roleValue } = await supabase.rpc("my_role");
      if (isRole(roleValue)) {
        return NextResponse.redirect(new URL(home(roleValue), url.origin));
      }
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/denied", url.origin));
    }
  }

  return NextResponse.redirect(new URL("/login", url.origin));
}
