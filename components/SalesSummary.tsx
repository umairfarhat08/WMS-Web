"use client";
import { currencies, moneyByCurrency, type Row } from "@/lib/data";
import { total } from "@/lib/store";
import { useI18n } from "@/lib/i18n";

function MoneyList({ rows, loansOnly }: { rows: Row[]; loansOnly?: boolean }) {
  const { locale } = useI18n();
  const amounts = moneyByCurrency(rows, loansOnly);
  const money = (amount: number, currency: string) =>
    `${amount.toLocaleString(locale === "fa" ? "fa-IR" : "en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {currencies.map(code => (
        <li key={code} className="flex justify-between gap-3">
          <span className="text-slate-500">{code}</span>
          <span className="font-semibold">{money(amounts[code], code)}</span>
        </li>
      ))}
    </ul>
  );
}

export function SalesCards({ rows }: { rows: Row[] }) {
  const { t, n } = useI18n();
  return (
    <div className="grid w-full gap-3 sm:grid-cols-3">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">{t("cartonsSold")}</p>
        <p className="text-3xl font-semibold">{n(total(rows, "cartons"))} <span className="text-base font-normal text-slate-500">{t("ctn")}</span></p>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">{t("totalSalesAmount")}</p>
        <MoneyList rows={rows} />
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">{t("totalLoansAmount")}</p>
        <MoneyList rows={rows} loansOnly />
      </div>
    </div>
  );
}

export function LoanCards({ rows }: { rows: Row[] }) {
  return (
    <div className="max-w-sm rounded-lg border border-slate-200 bg-white p-4">
      <MoneyList rows={rows} loansOnly />
    </div>
  );
}
