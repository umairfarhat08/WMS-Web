"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import { useStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages";
import type { AuditEntry, ChangeRequest, Row, Table } from "@/lib/data";

const sheetKey: Record<string, MessageKey> = { sales: "sales", production: "production", movements: "deliveries", materials: "materials" };
const sheetTable = (table: string): Table | null => table === "sales" || table === "production" || table === "materials" ? table : table === "movements" ? "moves" : null;

export default function Requests() {
  const store = useStore();
  const { t, n, valueLabel, errorText } = useI18n();
  const { requests, history, loading, role, decideRequest, removeEntry, nameOf } = store;
  const [detail, setDetail] = useState<ChangeRequest | null>(null);
  const [entry, setEntry] = useState<AuditEntry | null>(null);
  const sheet = (table: string) => sheetKey[table] ? t(sheetKey[table]) : table;

  const recordOf = (request: ChangeRequest) => {
    const table = sheetTable(request.table);
    return table ? store[table].find(row => row.id === request.rowId) : undefined;
  };
  const summary = (row?: Row) => row ? [row.date, nameOf(row.product), row.cartons && `${n(Number(row.cartons))} ${t("ctn")}`, row.customer, row.status && valueLabel(String(row.status))].filter(Boolean).join(" · ") : t("recordRemoved");
  const values = (data: Record<string, unknown> | null) => data ? Object.entries(data).filter(([key]) => !["created_by", "created_at", "updated_at"].includes(key)).map(([key, value]) => `${key}: ${valueLabel(String(value ?? ""))}`).join(", ") : "";

  async function approve(request: ChangeRequest) {
    if (request.kind === "delete") {
      if (!confirm(t("approveDelete"))) return;
      const table = sheetTable(request.table);
      if (!table) return;
      const error = await removeEntry(table, request.rowId);
      if (error) alert(errorText(error));
      return;
    }
    const error = await decideRequest(request.id, "approved");
    if (error) alert(errorText(error));
  }

  async function reject(request: ChangeRequest) {
    if (!confirm(t("rejectRequest"))) return;
    const error = await decideRequest(request.id, "rejected");
    if (error) alert(errorText(error));
  }

  if (loading) return <p className="text-sm text-slate-500">{t("loading")}</p>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">{t("requests")}</h1>
      <p className="mb-3 text-sm text-slate-500">{role === "super_admin" ? t("requestsAdminHint") : t("requestsOwnHint")}</p>
      <DataTable rows={requests} onRowClick={setDetail}
        columns={[
          { key: "kind", label: t("type"), format: v => valueLabel(String(v)) },
          { key: "table", label: t("sheet"), format: v => sheet(String(v)) },
          { key: "rowId", label: t("entry"), format: (_v, row) => summary(recordOf(row as unknown as ChangeRequest)) },
          { key: "reason", label: t("reason") },
          { key: "by", label: t("requestedBy") },
          { key: "status", label: t("status"), format: v => valueLabel(String(v)) },
          { key: "at", label: t("requestedAt") },
          { key: "decidedBy", label: t("decidedBy") },
          { key: "decidedAt", label: t("decidedAt") },
        ]}
        actions={role === "super_admin" ? request => request.status === "pending" ? (
          <div className="flex gap-3">
            <button className="text-blue-700" onClick={() => approve(request)}>{t("approve")}</button>
            <button className="text-red-600" onClick={() => reject(request)}>{t("reject")}</button>
          </div>
        ) : null : undefined} />

      {role === "super_admin" && (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">{t("history")}</h2>
          <p className="mb-3 text-sm text-slate-500">{t("historyHint")}</p>
          <DataTable rows={history} onRowClick={setEntry}
            columns={[
              { key: "at", label: t("when") },
              { key: "table", label: t("sheet"), format: v => sheet(String(v)) },
              { key: "action", label: t("action"), format: v => valueLabel(String(v)) },
              { key: "by", label: t("who") },
              { key: "oldData", label: t("oldValues"), format: (_v, row) => values((row as unknown as AuditEntry).oldData) },
              { key: "newData", label: t("newValues"), format: (_v, row) => values((row as unknown as AuditEntry).newData) },
            ]} />
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-semibold">{t("requestDetails")}</h2>
            <dl className="text-sm">
              {[[t("type"), valueLabel(detail.kind)], [t("sheet"), sheet(detail.table)], [t("entry"), summary(recordOf(detail))], [t("reason"), detail.reason], [t("requestedBy"), detail.by], [t("requestedAt"), detail.at], [t("status"), valueLabel(detail.status)], [t("decidedBy"), detail.decidedBy], [t("decidedAt"), detail.decidedAt], [t("usedAt"), detail.usedAt]]
                .filter(([, value]) => value)
                .map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="text-end font-medium">{value}</dd></div>)}
            </dl>
            <button className="btn mt-4 w-full" onClick={() => setDetail(null)}>{t("close")}</button>
          </div>
        </div>
      )}
      {entry && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4" onClick={() => setEntry(null)}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-semibold">{t("historyDetails")}</h2>
            <dl className="text-sm">
              {[[t("when"), entry.at], [t("sheet"), sheet(entry.table)], [t("action"), valueLabel(entry.action)], [t("who"), entry.by], [t("oldValues"), values(entry.oldData)], [t("newValues"), values(entry.newData)]]
                .filter(([, value]) => value)
                .map(([label, value]) => <div key={label} className="border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-medium break-words">{value}</dd></div>)}
            </dl>
            <button className="btn mt-4 w-full" onClick={() => setEntry(null)}>{t("close")}</button>
          </div>
        </div>
      )}
    </>
  );
}
