"use client";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

export type Column = { key: string; label: string; format?: (v: string | number, row?: R) => string };
type R = { id: string } & Record<string, unknown>;

export default function DataTable<T extends R>({ columns, rows, actions, onRowClick, onShownChange }: {
  columns: Column[]; rows: T[]; actions?: (r: T) => React.ReactNode; onRowClick?: (r: T) => void; onShownChange?: (rows: T[]) => void;
}) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const text = (r: T, c: Column) => c.format ? c.format(r[c.key] as string | number, r) : String(r[c.key] ?? "");
  const has = (s: string, q: string) => s.toLowerCase().includes(q.toLowerCase());

  const shown = rows.filter(r =>
    (!search || columns.some(c => has(text(r, c), search))) &&
    columns.every(c => !filters[c.key] || has(text(r, c), filters[c.key])));
  if (sort) {
    const col = columns.find(c => c.key === sort.key)!;
    shown.sort((a, b) => sort.dir * (typeof a[col.key] === "number"
      ? Number(a[col.key]) - Number(b[col.key])
      : text(a, col).localeCompare(text(b, col))));
  }
  const shownKey = shown.map(r => `${r.id}:${r.cartons ?? ""}:${r.price ?? ""}:${r.payment ?? ""}:${r.currency ?? ""}:${r.amount ?? ""}`).join(",");

  useEffect(() => { onShownChange?.(shown); }, [shownKey, onShownChange]);

  return (
    <div>
      <input className="field mb-3 max-w-xs" placeholder={t("searchAll")} value={search} onChange={e => setSearch(e.target.value)} />
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-start text-sm">
          <thead className="bg-slate-100">
            <tr>
              {columns.map(c => (
                <th key={c.key} className="border-b border-slate-200 p-2 align-top">
                  <button className="mb-1 font-semibold whitespace-nowrap" onClick={() => setSort(s => ({ key: c.key, dir: s?.key === c.key && s.dir === 1 ? -1 : 1 }))}>
                    {c.label} {sort?.key === c.key ? (sort.dir === 1 ? "▲" : "▼") : ""}
                  </button>
                  <input aria-label={t("filterColumn", { label: c.label })} className="field !py-1 min-w-24 font-normal" placeholder={t("filter")} value={filters[c.key] ?? ""} onChange={e => setFilters({ ...filters, [c.key]: e.target.value })} />
                </th>
              ))}
              {actions && <th className="border-b border-slate-200 p-2">{t("actions")}</th>}
            </tr>
          </thead>
          <tbody>
            {shown.map(r => (
              <tr key={r.id} onClick={() => onRowClick?.(r)} className={`border-b border-slate-100 hover:bg-slate-50 ${onRowClick ? "cursor-pointer" : ""}`}>
                {columns.map(c => <td key={c.key} className="p-2 whitespace-nowrap">{text(r, c)}</td>)}
                {actions && <td className="p-2 whitespace-nowrap" onClick={e => e.stopPropagation()}>{actions(r)}</td>}
              </tr>
            ))}
            {!shown.length && <tr><td className="p-6 text-center text-slate-500" colSpan={columns.length + 1}>{t("noRecords")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
