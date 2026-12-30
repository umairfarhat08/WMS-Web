"use client";
import { LoanCards, SalesCards } from "@/components/SalesSummary";
import { useStore, total } from "@/lib/store";
import { canSeeSalesMoney } from "@/lib/permissions";
import { ymd, type Row } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

function Group({ title, items }: { title: string; items: [string, number, string][] }) {
  const { n } = useI18n();
  return (
    <section className="mb-6">
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {items.map(([label, value, unit]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-3xl font-semibold">{n(value)} <span className="text-base font-normal text-slate-500">{unit}</span></p>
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
  const { t } = useI18n();
  const sum = (k: "factory" | "store" | "total") => stock.reduce((n, r) => n + r[k], 0);
  const period = (rows: Row[]): [string, number, string][] =>
    ([[t("today"), 1], [t("last7"), 7], [t("last30"), 30]] as const).map(([label, days]) =>
      [label, total(inPeriod(rows, days), "cartons"), t("ctn")]);
  const admin = role === "super_admin" || role === "admin";
  const money = canSeeSalesMoney(role);
  const totalStock: [string, number, string] = [t("totalStock"), sum("total"), t("ctn")];
  const factoryStock: [string, number, string] = [t("factoryStock"), sum("factory"), t("ctn")];
  const storeStock: [string, number, string] = [t("storeStock"), sum("store"), t("ctn")];
  const periods = admin ? [[t("today"), 1], [t("last7"), 7], [t("last30"), 30]] as const : [[t("today"), 1]] as const;

  if (loading) return <p className="text-sm text-slate-500">{t("loading")}</p>;

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">{t("dashboard")}</h1>
      {admin && <Group title={t("stock")} items={[totalStock, factoryStock, storeStock]} />}
      {role === "sale_manager" && <Group title={t("stock")} items={[storeStock, factoryStock, totalStock]} />}
      {(admin || role === "factory_manager") && <Group title={t("produced")} items={period(production)} />}
      {money && periods.map(([label, days]) => (
        <section key={label} className="mb-6">
          <h2 className="mb-2 font-semibold">{t("soldPeriod", { period: label })}</h2>
          <SalesCards rows={inPeriod(sales, days)} />
        </section>
      ))}
      {money && (
        <section className="mb-6">
          <h2 className="mb-2 font-semibold">{t("allLoans")}</h2>
          <LoanCards rows={sales} />
        </section>
      )}
      {(admin || role === "factory_manager") && <Group title={t("rawInHand")} items={[[t("khamira"), raw.khamira, t("kg")], [t("plastic"), raw.plastic, t("kg")], [t("rwCarton"), raw.rcarton, t("pcs")]]} />}
    </>
  );
}
