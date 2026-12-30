"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";
import { useStore } from "@/lib/store";
import { say, wholeOpening } from "@/lib/forms";
import { useI18n } from "@/lib/i18n";
import type { Product } from "@/lib/data";

export default function Products() {
  const { products, loading, role, updateProduct, addProduct, deleteProduct, toggleProduct } = useStore();
  const { t, errorText } = useI18n();
  const [editing, setEditing] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const openingFields = [
    { key: "sku", label: t("sku"), type: "text" as const, optional: true },
    { key: "factory", label: t("openingFactory"), type: "number" as const },
    { key: "store", label: t("openingStore"), type: "number" as const },
  ];
  if (loading) return <p className="text-sm text-slate-500">{t("loading")}</p>;
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("products")}</h1>
        {role === "super_admin" && <button className="btn" onClick={() => setAdding(true)}>{t("addProduct")}</button>}
      </div>
      <p className="mb-3 text-sm text-slate-500">{t("productsHint")}</p>
      <DataTable rows={products}
        columns={[
          { key: "name", label: t("product") },
          { key: "sku", label: t("sku") },
          { key: "factory", label: t("openingFactory") },
          { key: "store", label: t("openingStore") },
          { key: "active", label: t("active"), format: v => v ? t("yes") : t("no") },
        ]}
        actions={role === "super_admin" ? p => (
          <div className="flex gap-3">
            <button className="text-blue-700" onClick={() => setEditing(p)}>{t("edit")}</button>
            {!p.active && <button className="text-blue-700" onClick={async () => { const error = await toggleProduct(p.id, true); if (error) alert(errorText(error)); }}>{t("show")}</button>}
            <button className="text-red-600" onClick={async () => {
              if (!confirm(t("removeProduct", { name: p.name }))) return;
              const error = await deleteProduct(p.id);
              if (error) alert(errorText(error));
            }}>{t("remove")}</button>
          </div>
        ) : undefined} />
      {adding && (
        <Modal title={t("addProduct")} initial={{ factory: 0, store: 0 }}
          fields={[{ key: "name", label: t("productName"), type: "text" }, ...openingFields]}
          validate={v => !v.name.trim() ? t("enterProductName") : products.some(p => p.name.toLowerCase() === v.name.trim().toLowerCase()) ? t("errNameUsed") : say(t, wholeOpening(v.factory) ?? wholeOpening(v.store))}
          onClose={() => setAdding(false)}
          onSave={async v => { const error = await addProduct(v); if (!error) setAdding(false); return error; }} />
      )}
      {editing && (
        <Modal title={t("editProduct", { name: editing.name })} initial={{ sku: editing.sku, factory: editing.factory, store: editing.store }}
          fields={openingFields}
          validate={v => say(t, wholeOpening(v.factory) ?? wholeOpening(v.store))}
          onClose={() => setEditing(null)}
          onSave={async v => { const error = await updateProduct(editing.id, v); if (!error) setEditing(null); return error; }} />
      )}
    </>
  );
}
