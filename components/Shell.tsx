"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { pages } from "@/lib/permissions";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages";
import LanguageSwitch from "./LanguageSwitch";

const pageKey: Record<string, MessageKey> = {
  "/": "dashboard", "/entry": "newRawMaterial", "/products": "products", "/stock": "stock",
  "/sales": "sales", "/production": "production", "/deliveries": "deliveries", "/materials": "materials",
  "/requests": "requests", "/stock-requests": "stockRequests", "/users": "users",
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const { role, loadError } = useStore();
  const { t, roleLabel, errorText } = useI18n();
  const path = usePathname().replace(/(.)\/$/, "$1") || "/";

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-slate-900 p-3 text-white md:w-56">
        <p className="mb-3 font-semibold">{t("appName")}</p>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {pages.filter(p => p.roles.includes(role)).map(p => (
            <Link key={p.path} href={p.path} className={`rounded px-3 py-2 text-sm whitespace-nowrap ${path === p.path ? "bg-blue-600" : "hover:bg-slate-700"}`}>{t(pageKey[p.path])}</Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-sm">
          <span>{roleLabel(role)}</span>
          <div className="flex flex-wrap items-center gap-3">
            <LanguageSwitch />
            <a className="underline" href="/auth/signout">{t("signOut")}</a>
          </div>
        </div>
        <main className="p-4 md:p-6">
          {loadError && <p role="alert" className="mb-4 text-sm text-red-600">{errorText(loadError)}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
