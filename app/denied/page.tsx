import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionRole } from "@/lib/auth";
import { home } from "@/lib/permissions";

export default async function Denied() {
  const session = await getSessionRole();
  if (session.role) redirect(home(session.role));
  if (session.signedIn) redirect("/auth/signout?denied=1");

  return (
    <div className="p-10 text-center">
      <h1 className="text-xl font-semibold">Access denied</h1>
      <p className="my-3">This email is not on the approved list. Contact your Super Admin.</p>
      <Link className="text-blue-700 underline" href="/login">Back to sign in</Link>
    </div>
  );
}
