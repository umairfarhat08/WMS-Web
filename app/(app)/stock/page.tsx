"use client";
import DataTable from "@/components/DataTable";
import { useStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";

export default function Stock() {
  const { stock, loading } = useStore();
  const { t } = useI18n();
  if (loading) return <p className="text-sm text-slate-500">{t("loading")}</p>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">{t("stockCtn")}</h1>
      <DataTable rows={stock} columns={[{ key: "name", label: t("product") }, { key: "sku", label: t("sku") },
        { key: "factory", label: t("factoryStockCol") }, { key: "store", label: t("storeStockCol") }, { key: "total", label: t("totalStockCol") }]} />
    </>
  );
}
