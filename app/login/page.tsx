import { redirect } from "next/navigation";
import { getSessionRole } from "@/lib/auth";
import { home } from "@/lib/permissions";
import LoginCard from "./login-card";

export default async function Login() {
  const session = await getSessionRole();
  if (session.role) redirect(home(session.role));
  if (session.signedIn) redirect("/auth/signout?denied=1");
  return <LoginCard />;
}
