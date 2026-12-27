"use client";
import { LoanCards, SalesCards } from "@/components/SalesSummary";
import { useStore, total } from "@/lib/store";
import { canSeeSalesMoney } from "@/lib/permissions";
import { ymd, type Row } from "@/lib/data";

function Group({ title, items }: { title: string; items: [string, number, string][] }) {
  return (
    <section className="mb-6">
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map(([label, n, unit]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-3xl font-semibold">{n.toLocaleString()} <span className="text-base font-normal text-slate-500">{unit}</span></p>
          </div>
        ))}
      </div>
    </section>
  );
}

const inPeriod = (rows: Row[], days: number) =>
  rows.filter(r => String(r.date) >= ymd(days - 1) && String(r.date) <= ymd());

export default function Dashboard() {
  const { loading, stock, raw, sales, production, role } = useStore();
  const sum = (k: "factory" | "store" | "total") => stock.reduce((t, r) => t + r[k], 0);
  const period = (rows: Row[]): [string, number, string][] =>
    ([["Today", 1], ["Last 7 days", 7], ["Last 30 days", 30]] as const).map(([label, days]) =>
      [label, total(inPeriod(rows, days), "cartons"), "ctn"]);
  const admin = role === "super_admin" || role === "admin";
  const money = canSeeSalesMoney(role);
  const t: [string, number, string] = ["Total stock", sum("total"), "ctn"];
  const f: [string, number, string] = ["Factory stock", sum("factory"), "ctn"];
  const s: [string, number, string] = ["Store stock", sum("store"), "ctn"];
  const periods = admin ? [["Today", 1], ["Last 7 days", 7], ["Last 30 days", 30]] as const : [["Today", 1]] as const;

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Dashboard</h1>
      {admin && <Group title="Stock" items={[t, f, s]} />}
      {role === "sale_manager" && <Group title="Stock" items={[s, f, t]} />}
      {(admin || role === "factory_manager") && <Group title="Produced" items={period(production)} />}
      {money && periods.map(([label, days]) => (
        <section key={label} className="mb-6">
          <h2 className="mb-2 font-semibold">Sold · {label}</h2>
          <SalesCards rows={inPeriod(sales, days)} />
        </section>
      ))}
      {money && (
        <section className="mb-6">
          <h2 className="mb-2 font-semibold">All loans</h2>
          <LoanCards rows={sales} />
        </section>
      )}
      {(admin || role === "factory_manager") && <Group title="Raw material in hand" items={[["Khamira", raw.khamira, "kg"], ["Plastic", raw.plastic, "kg"], ["R.W Carton", raw.rcarton, "pcs"]]} />}
    </>
  );
}
