"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { pages, roles } from "@/lib/permissions";

export default function Shell({ children }: { children: React.ReactNode }) {
  const { role, loadError } = useStore();
  const path = usePathname().replace(/(.)\/$/, "$1") || "/";

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-slate-900 p-3 text-white md:w-56">
        <p className="mb-3 font-semibold">Nabmaya.co WMS</p>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {pages.filter(p => p.roles.includes(role)).map(p => (
            <Link key={p.path} href={p.path} className={`rounded px-3 py-2 text-sm whitespace-nowrap ${path === p.path ? "bg-blue-600" : "hover:bg-slate-700"}`}>{p.label}</Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-sm">
          <span>{roles[role]}</span>
          <a className="underline" href="/auth/signout">Sign out</a>
        </div>
        <main className="p-4 md:p-6">
          {loadError && <p role="alert" className="mb-4 text-sm text-red-600">{loadError}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}
