import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isRole } from "@/lib/roles";
import { canOpen, home } from "@/lib/permissions";
import type { Role } from "@/lib/data";

export async function getSessionRole(): Promise<{ email: string | null; role: Role | null; signedIn: boolean }> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return { email: null, role: null, signedIn: false };
  const email = typeof claims.email === "string" ? claims.email : null;
  const { data: role } = await supabase.rpc("my_role");
  return { email, role: isRole(role) ? role : null, signedIn: true };
}

export async function requireSession(): Promise<{ email: string | null; role: Role }> {
  const session = await getSessionRole();
  if (!session.signedIn) redirect("/login");
  if (!session.role) redirect("/auth/signout?denied=1");
  return { email: session.email, role: session.role };
}

export async function requirePage(path: string) {
  const session = await requireSession();
  if (!canOpen(session.role, path)) redirect(home(session.role));
  return session;
}
