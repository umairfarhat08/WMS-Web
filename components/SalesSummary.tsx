"use client";
import { currencies, formatMoney, moneyByCurrency, type Row } from "@/lib/data";
import { total } from "@/lib/store";

function MoneyList({ rows, loansOnly }: { rows: Row[]; loansOnly?: boolean }) {
  const amounts = moneyByCurrency(rows, loansOnly);
  return (
    <ul className="mt-2 space-y-1 text-sm">
      {currencies.map(code => (
        <li key={code} className="flex justify-between gap-3">
          <span className="text-slate-500">{code}</span>
          <span className="font-semibold">{formatMoney(amounts[code], code)}</span>
        </li>
      ))}
    </ul>
  );
}

export function SalesCards({ rows }: { rows: Row[] }) {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-3">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">Cartons sold</p>
        <p className="text-3xl font-semibold">{total(rows, "cartons").toLocaleString()} <span className="text-base font-normal text-slate-500">ctn</span></p>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">Total sales amount</p>
        <MoneyList rows={rows} />
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <p className="text-sm text-slate-500">Total loans amount</p>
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
