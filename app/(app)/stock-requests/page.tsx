"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";
import { useStore } from "@/lib/store";
import { wholeNumber } from "@/lib/forms";
import { canAdvanceStockRequest, canRequestFactoryStock } from "@/lib/permissions";
import { ymd, type StockRequest } from "@/lib/data";

const statusLabel: Record<string, string> = {
  requested: "Waiting",
  acknowledged: "Acknowledged",
  sent: "Sent",
};

export default function StockRequests() {
  const { stockRequests, stock, loading, role, nameOf, productOptions, requestFactoryStock, advanceStockRequest, deleteStockRequest } = useStore();
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState<StockRequest | null>(null);
  const factoryOf = (id: string) => stock.find(row => row.id === id)?.factory ?? 0;
  const productChoices = productOptions.map(option => ({
    value: option.value,
    label: `${option.label} (factory ${factoryOf(option.value).toLocaleString()} ctn)`,
  }));

  async function advance(request: StockRequest, status: "acknowledged" | "sent") {
    const error = await advanceStockRequest(request.id, status);
    if (error) alert(error);
  }

  async function remove(request: StockRequest) {
    if (!confirm("Delete this stock request and move the cartons back to the factory?")) return;
    const error = await deleteStockRequest(request.id);
    if (error) alert(error);
  }

  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Stock requests</h1>
        {canRequestFactoryStock(role) && <button className="btn" onClick={() => setAdding(true)}>Request from factory</button>}
      </div>
      <p className="mb-3 text-sm text-slate-500">
        {role === "sale_manager"
          ? "Request cartons from factory stock. If the factory has enough, they move to the store at once. Factory Manager then acknowledges and marks them sent."
          : "Sale Manager requests move cartons from factory to store at once. Acknowledge the request, then mark it sent when the cartons are ready or on the way."}
      </p>
      <DataTable rows={stockRequests} onRowClick={setDetail}
        columns={[
          { key: "date", label: "Date" },
          { key: "product", label: "Product", format: nameOf },
          { key: "cartons", label: "Cartons (ctn)" },
          { key: "status", label: "Status", format: v => statusLabel[String(v)] ?? String(v) },
          { key: "by", label: "Requested by" },
          { key: "at", label: "Requested at" },
        ]}
        actions={canAdvanceStockRequest(role) ? request => (
          <div className="flex gap-3">
            {canAdvanceStockRequest(role) && request.status === "requested" && <button className="text-blue-700" onClick={() => advance(request, "acknowledged")}>Acknowledge</button>}
            {canAdvanceStockRequest(role) && request.status === "acknowledged" && <button className="text-blue-700" onClick={() => advance(request, "sent")}>Mark sent</button>}
            {role === "super_admin" && <button className="text-red-600" onClick={() => remove(request)}>Delete</button>}
          </div>
        ) : undefined} />

      {adding && (
        <Modal title="Request from factory" submitLabel="Send request" initial={{ date: ymd() }}
          fields={[
            { key: "date", label: "Date", type: "date" },
            { key: "product", label: "Product", type: "select", options: productChoices },
            { key: "cartons", label: "Cartons (ctn)", type: "number" },
            { key: "notes", label: "Notes", type: "text", optional: true },
          ]}
          validate={v => wholeNumber(v.cartons) ?? (Number(v.cartons) > factoryOf(v.product) ? "The factory does not have enough cartons for this request." : null)}
          onClose={() => setAdding(false)}
          onSave={async v => { const error = await requestFactoryStock(v); if (!error) setAdding(false); return error; }} />
      )}

      {detail && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-semibold">Stock request details</h2>
            <dl className="text-sm">
              {[["Date", detail.date], ["Product", nameOf(detail.product)], ["Cartons", `${detail.cartons} ctn`], ["Status", statusLabel[detail.status] ?? detail.status], ["Notes", detail.notes], ["Requested by", detail.by], ["Requested at", detail.at], ["Acknowledged by", detail.acknowledgedBy], ["Acknowledged at", detail.acknowledgedAt], ["Sent by", detail.sentBy], ["Sent at", detail.sentAt]]
                .filter(([, value]) => value)
                .map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="text-right font-medium">{value}</dd></div>)}
            </dl>
            <button className="btn mt-4 w-full" onClick={() => setDetail(null)}>Close</button>
          </div>
        </div>
      )}
    </>
  );
}
