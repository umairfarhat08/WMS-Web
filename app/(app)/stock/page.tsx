"use client";
import DataTable from "@/components/DataTable";
import { useStore } from "@/lib/store";

export default function Stock() {
  const { stock, loading } = useStore();
  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Stock (ctn)</h1>
      <DataTable rows={stock} columns={[{ key: "name", label: "Product" }, { key: "sku", label: "SKU" },
        { key: "factory", label: "Factory Stock" }, { key: "store", label: "Store Stock" }, { key: "total", label: "Total Stock" }]} />
    </>
  );
}
