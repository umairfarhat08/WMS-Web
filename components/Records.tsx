"use client";
import { useCallback, useState } from "react";
import DataTable, { type Column } from "./DataTable";
import Modal, { type Field } from "./Modal";
import { SalesCards } from "./SalesSummary";
import { useStore, total } from "@/lib/store";
import { canAdd, canEditRow, canFilterDates, canRequestDelete, canRequestEdit, canSeeSalesMoney, canUseApprovedEdit, openRequest } from "@/lib/permissions";
import { ymd, type Row, type Table } from "@/lib/data";

export default function Records({ table, title, columns, fields, validate, initial, totals }: {
  table: Table; title: string; columns: Column[]; fields: Field[];
  validate?: (v: Record<string, string>) => string | null;
  initial?: Record<string, string>;
  totals?: { key: string; label: string; unit: string }[];
}) {
  const store = useStore();
  const { role, loading, saveEntry, removeEntry, requests, stockRequests, requestChange, productChoices } = store;
  const [open, setOpen] = useState<Row | "new" | null>(null);
  const [asking, setAsking] = useState<{ row: Row; kind: "edit" | "delete" } | null>(null);
  const [detail, setDetail] = useState<Row | null>(null);
  const [range, setRange] = useState({ preset: "all", from: "", to: "" });
  const [visible, setVisible] = useState<Row[]>([]);
  const editing = open && open !== "new" ? open : null;
  const formFields = fields.map(field => field.key === "product" ? { ...field, options: productChoices(editing ? String(editing.product) : undefined) } : field);
  const text = (r: Row, c: Column) => c.format ? c.format(r[c.key], r) : String(r[c.key] ?? "");
  const source = store[table];
  const showMoney = table === "sales" && canSeeSalesMoney(role);
  const lockedMove = (r: Row) => table === "moves" && stockRequests.some(request => request.movementId === r.id);
  const canEdit = (r: Row) => !lockedMove(r) && (canEditRow(role, table, r) || canUseApprovedEdit(role, table, r, requests));
  const hasActions = (r: Row) => lockedMove(r) || canEdit(r) || canRequestEdit(role, table, r, requests) || canRequestDelete(role, table, r, requests)
    || Boolean(openRequest(requests, table, r.id, "edit") || openRequest(requests, table, r.id, "delete"));

  const rows = source
    .filter(r => (!range.from || String(r.date) >= range.from) && (!range.to || String(r.date) <= range.to))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const preset = (p: string) => setRange({ preset: p, from: p === "all" || p === "custom" ? "" : ymd(Number(p) - 1), to: p === "all" || p === "custom" ? "" : ymd() });
  const onShownChange = useCallback((next: Row[]) => setVisible(next), []);

  async function remove(r: Row) {
    if (!confirm("Delete this record?")) return;
    const error = await removeEntry(table, r.id);
    if (error) alert(error);
  }

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;

  return (
    <>
      <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {canAdd(role, table) && <button className="btn" onClick={() => setOpen("new")}>New entry</button>}
        </div>
        {showMoney && <div className="w-full lg:max-w-3xl"><SalesCards rows={visible} /></div>}
      </div>
      {canFilterDates(role) && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          {[["all", "All"], ["1", "Today"], ["7", "7 days"], ["30", "30 days"], ["custom", "Custom"]].map(([k, label]) => (
            <button key={k} className={range.preset === k ? "btn" : "btn-plain bg-white"} onClick={() => preset(k)}>{label}</button>
          ))}
          {range.preset === "custom" && (["from", "to"] as const).map(k => (
            <label key={k} className="flex items-center gap-1 capitalize">{k}
              <input type="date" className="field !w-auto" value={range[k]} onChange={e => setRange({ ...range, [k]: e.target.value })} />
            </label>
          ))}
        </div>
      )}
      {totals && !showMoney && <p className="mb-3 text-sm text-slate-600">{totals.map(t => `${t.label}: ${total(rows, t.key).toLocaleString()} ${t.unit}`).join("  ·  ")}</p>}
      <p className="mb-2 text-xs text-slate-500">Tap a row to see full details.</p>
      <DataTable columns={columns} rows={rows} onShownChange={showMoney ? onShownChange : undefined} onRowClick={setDetail} actions={rows.some(hasActions) ? r => (
        <div className="flex gap-3">
          {lockedMove(r) && <span className="text-slate-500">From stock request</span>}
          {canEdit(r) && <button className="text-blue-700" onClick={() => setOpen(r)}>Edit</button>}
          {role === "super_admin" && canEditRow(role, table, r) && !lockedMove(r) && <button className="text-red-600" onClick={() => remove(r)}>Delete</button>}
          {!lockedMove(r) && canRequestEdit(role, table, r, requests) && <button className="text-blue-700" onClick={() => setAsking({ row: r, kind: "edit" })}>Request edit</button>}
          {!lockedMove(r) && canRequestDelete(role, table, r, requests) && <button className="text-red-600" onClick={() => setAsking({ row: r, kind: "delete" })}>Request delete</button>}
          {openRequest(requests, table, r.id, "edit")?.status === "pending" && <span className="text-slate-500">Edit requested</span>}
          {openRequest(requests, table, r.id, "delete")?.status === "pending" && <span className="text-slate-500">Delete requested</span>}
        </div>
      ) : undefined} />

      {detail && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-semibold">Entry details</h2>
            <dl className="text-sm">
              {[...columns.map(c => [c.label, text(detail, c)]), ["Notes", detail.notes], ["Added by", detail.by], ["Added at", detail.at], ["Edited by", detail.editedBy], ["Edited at", detail.editedAt]]
                .filter(([label, value], i, all) => value && all.findIndex(x => x[0] === label) === i)
                .map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium">{value}</dd></div>)}
            </dl>
            <button className="btn mt-4 w-full" onClick={() => setDetail(null)}>Close</button>
          </div>
        </div>
      )}
      {open && (
        <Modal title={editing ? "Edit entry" : "New entry"} fields={formFields}
          initial={editing ?? { date: ymd(), ...initial }}
          validate={validate}
          onClose={() => setOpen(null)}
          onSave={async v => {
            const error = await saveEntry(table, v, editing?.id);
            if (!error) setOpen(null);
            return error;
          }} />
      )}
      {asking && (
        <Modal title={asking.kind === "edit" ? "Request edit" : "Request delete"} submitLabel="Send request"
          fields={[{ key: "reason", label: "Reason", type: "text" }]} initial={{}}
          validate={v => v.reason.trim() ? null : "Enter a reason."}
          onClose={() => setAsking(null)}
          onSave={async v => {
            const error = await requestChange(table, asking.row.id, asking.kind, String(v.reason));
            if (!error) setAsking(null);
            return error;
          }} />
      )}
    </>
  );
}
