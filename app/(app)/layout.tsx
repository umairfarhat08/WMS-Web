import { headers } from "next/headers";
import Shell from "@/components/Shell";
import { StoreProvider } from "@/lib/store";
import { requirePage, requireSession } from "@/lib/auth";
import { pages } from "@/lib/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const path = ((await headers()).get("x-pathname") ?? "/").replace(/(.)\/$/, "$1") || "/";
  const session = pages.some(p => p.path === path) ? await requirePage(path) : await requireSession();
  return <StoreProvider role={session.role}><Shell>{children}</Shell></StoreProvider>;
}
