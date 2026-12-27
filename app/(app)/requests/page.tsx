"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import { useStore } from "@/lib/store";
import type { AuditEntry, ChangeRequest, Row, Table } from "@/lib/data";

const sheets: Record<string, string> = { sales: "Sales", production: "Production", movements: "Deliveries & Returns", materials: "Raw Materials" };
const sheetTable = (table: string): Table | null => table === "sales" || table === "production" || table === "materials" ? table : table === "movements" ? "moves" : null;

export default function Requests() {
  const store = useStore();
  const { requests, history, loading, role, decideRequest, removeEntry, nameOf } = store;
  const [detail, setDetail] = useState<ChangeRequest | null>(null);
  const [entry, setEntry] = useState<AuditEntry | null>(null);

  const recordOf = (request: ChangeRequest) => {
    const table = sheetTable(request.table);
    return table ? store[table].find(row => row.id === request.rowId) : undefined;
  };
  const summary = (row?: Row) => row ? [row.date, nameOf(row.product), row.cartons && `${row.cartons} ctn`, row.customer, row.status].filter(Boolean).join(" · ") : "Record removed";
  const values = (data: Record<string, unknown> | null) => data ? Object.entries(data).filter(([key]) => !["created_by", "created_at", "updated_at"].includes(key)).map(([key, value]) => `${key}: ${value ?? ""}`).join(", ") : "";

  async function approve(request: ChangeRequest) {
    if (request.kind === "delete") {
      if (!confirm("Approve this delete and remove the record?")) return;
      const table = sheetTable(request.table);
      if (!table) return;
      const error = await removeEntry(table, request.rowId);
      if (error) alert(error);
      return;
    }
    const error = await decideRequest(request.id, "approved");
    if (error) alert(error);
  }

  async function reject(request: ChangeRequest) {
    if (!confirm("Reject this request?")) return;
    const error = await decideRequest(request.id, "rejected");
    if (error) alert(error);
  }

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Requests</h1>
      <p className="mb-3 text-sm text-slate-500">{role === "super_admin" ? "Approve or reject edit and delete requests. Only Super Admin can delete a record." : "Your edit and delete requests. A saved entry stays locked until Super Admin approves one edit."}</p>
      <DataTable rows={requests} onRowClick={setDetail}
        columns={[
          { key: "kind", label: "Type" },
          { key: "table", label: "Sheet", format: v => sheets[String(v)] ?? String(v) },
          { key: "rowId", label: "Entry", format: (_v, row) => summary(recordOf(row as unknown as ChangeRequest)) },
          { key: "reason", label: "Reason" },
          { key: "by", label: "Requested by" },
          { key: "status", label: "Status" },
          { key: "at", label: "Requested at" },
          { key: "decidedBy", label: "Decided by" },
          { key: "decidedAt", label: "Decided at" },
        ]}
        actions={role === "super_admin" ? request => request.status === "pending" ? (
          <div className="flex gap-3">
            <button className="text-blue-700" onClick={() => approve(request)}>Approve</button>
            <button className="text-red-600" onClick={() => reject(request)}>Reject</button>
          </div>
        ) : null : undefined} />

      {role === "super_admin" && (
        <div className="mt-8">
          <h2 className="mb-3 text-xl font-semibold">History</h2>
          <p className="mb-3 text-sm text-slate-500">Old values, new values, who changed the record, and when.</p>
          <DataTable rows={history} onRowClick={setEntry}
            columns={[
              { key: "at", label: "When" },
              { key: "table", label: "Sheet", format: v => sheets[String(v)] ?? String(v) },
              { key: "action", label: "Action" },
              { key: "by", label: "Who" },
              { key: "oldData", label: "Old values", format: (_v, row) => values((row as unknown as AuditEntry).oldData) },
              { key: "newData", label: "New values", format: (_v, row) => values((row as unknown as AuditEntry).newData) },
            ]} />
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-semibold">Request details</h2>
            <dl className="text-sm">
              {[["Type", detail.kind], ["Sheet", sheets[detail.table] ?? detail.table], ["Entry", summary(recordOf(detail))], ["Reason", detail.reason], ["Requested by", detail.by], ["Requested at", detail.at], ["Status", detail.status], ["Decided by", detail.decidedBy], ["Decided at", detail.decidedAt], ["Used at", detail.usedAt]]
                .filter(([, value]) => value)
                .map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium">{value}</dd></div>)}
            </dl>
            <button className="btn mt-4 w-full" onClick={() => setDetail(null)}>Close</button>
          </div>
        </div>
      )}
      {entry && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4" onClick={() => setEntry(null)}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-semibold">History details</h2>
            <dl className="text-sm">
              {[["When", entry.at], ["Sheet", sheets[entry.table] ?? entry.table], ["Action", entry.action], ["Who", entry.by], ["Old values", values(entry.oldData)], ["New values", values(entry.newData)]]
                .filter(([, value]) => value)
                .map(([label, value]) => <div key={label} className="border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="mt-1 font-medium break-words">{value}</dd></div>)}
            </dl>
            <button className="btn mt-4 w-full" onClick={() => setEntry(null)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
