import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const supabase = await createClient();
  await supabase.auth.signOut();
  const next = url.searchParams.get("denied") === "1" ? "/denied" : "/login";
  return NextResponse.redirect(new URL(next, url.origin));
}

export async function POST(request: Request) {
  return GET(request);
}
