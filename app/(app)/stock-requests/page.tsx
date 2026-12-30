"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";
import { useStore } from "@/lib/store";
import { say, wholeNumber } from "@/lib/forms";
import { canAdvanceStockRequest, canRequestFactoryStock } from "@/lib/permissions";
import { ymd, type StockRequest } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

export default function StockRequests() {
  const { stockRequests, stock, loading, role, nameOf, productOptions, requestFactoryStock, advanceStockRequest, deleteStockRequest } = useStore();
  const { t, n, valueLabel, errorText } = useI18n();
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState<StockRequest | null>(null);
  const factoryOf = (id: string) => stock.find(row => row.id === id)?.factory ?? 0;
  const productChoices = productOptions.map(option => ({
    value: option.value,
    label: `${option.label} (${t("factoryCount", { n: n(factoryOf(option.value)) })})`,
  }));

  async function advance(request: StockRequest, status: "acknowledged" | "sent") {
    const error = await advanceStockRequest(request.id, status);
    if (error) alert(errorText(error));
  }

  async function remove(request: StockRequest) {
    if (!confirm(t("deleteStockRequest"))) return;
    const error = await deleteStockRequest(request.id);
    if (error) alert(errorText(error));
  }

  if (loading) return <p className="text-sm text-slate-500">{t("loading")}</p>;
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("stockRequests")}</h1>
        {canRequestFactoryStock(role) && <button className="btn" onClick={() => setAdding(true)}>{t("requestFromFactory")}</button>}
      </div>
      <p className="mb-3 text-sm text-slate-500">
        {role === "sale_manager" ? t("stockRequestSaleHint") : t("stockRequestFactoryHint")}
      </p>
      <DataTable rows={stockRequests} onRowClick={setDetail}
        columns={[
          { key: "date", label: t("date") },
          { key: "product", label: t("product"), format: nameOf },
          { key: "cartons", label: t("cartons") },
          { key: "status", label: t("status"), format: v => valueLabel(String(v)) },
          { key: "by", label: t("requestedBy") },
          { key: "at", label: t("requestedAt") },
        ]}
        actions={canAdvanceStockRequest(role) ? request => (
          <div className="flex gap-3">
            {canAdvanceStockRequest(role) && request.status === "requested" && <button className="text-blue-700" onClick={() => advance(request, "acknowledged")}>{t("acknowledge")}</button>}
            {canAdvanceStockRequest(role) && request.status === "acknowledged" && <button className="text-blue-700" onClick={() => advance(request, "sent")}>{t("markSent")}</button>}
            {role === "super_admin" && <button className="text-red-600" onClick={() => remove(request)}>{t("delete")}</button>}
          </div>
        ) : undefined} />

      {adding && (
        <Modal title={t("requestFromFactory")} submitLabel={t("sendRequest")} initial={{ date: ymd() }}
          fields={[
            { key: "date", label: t("date"), type: "date" },
            { key: "product", label: t("product"), type: "select", options: productChoices },
            { key: "cartons", label: t("cartons"), type: "number" },
            { key: "notes", label: t("notes"), type: "text", optional: true },
          ]}
          validate={v => say(t, wholeNumber(v.cartons)) ?? (Number(v.cartons) > factoryOf(v.product) ? t("notEnoughFactory") : null)}
          onClose={() => setAdding(false)}
          onSave={async v => { const error = await requestFactoryStock(v); if (!error) setAdding(false); return error; }} />
      )}

      {detail && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5" onClick={e => e.stopPropagation()}>
            <h2 className="mb-3 text-lg font-semibold">{t("stockRequestDetails")}</h2>
            <dl className="text-sm">
              {[[t("date"), detail.date], [t("product"), nameOf(detail.product)], [t("cartons"), `${n(detail.cartons)} ${t("ctn")}`], [t("status"), valueLabel(detail.status)], [t("notes"), detail.notes], [t("requestedBy"), detail.by], [t("requestedAt"), detail.at], [t("acknowledgedBy"), detail.acknowledgedBy], [t("acknowledgedAt"), detail.acknowledgedAt], [t("sentBy"), detail.sentBy], [t("sentAt"), detail.sentAt]]
                .filter(([, value]) => value)
                .map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-2"><dt className="text-slate-500">{label}</dt><dd className="text-end font-medium">{value}</dd></div>)}
            </dl>
            <button className="btn mt-4 w-full" onClick={() => setDetail(null)}>{t("close")}</button>
          </div>
        </div>
      )}
    </>
  );
}
