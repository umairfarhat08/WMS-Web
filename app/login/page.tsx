import { redirect } from "next/navigation";
import { getSessionRole } from "@/lib/auth";
import { home } from "@/lib/permissions";
import GoogleButton from "./google-button";

export default async function Login() {
  const session = await getSessionRole();
  if (session.role) redirect(home(session.role));
  if (session.signedIn) redirect("/auth/signout?denied=1");

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-xl font-semibold">Nabmaya.co WMS</h1>
        <p className="mt-2 mb-6 text-sm text-slate-500">Sign in with your approved Google account.</p>
        <GoogleButton />
      </div>
    </div>
  );
}
