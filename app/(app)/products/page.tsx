"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";
import { useStore } from "@/lib/store";
import { wholeOpening } from "@/lib/forms";
import type { Product } from "@/lib/data";

export default function Products() {
  const { products, loading, role, updateProduct, addProduct, deleteProduct, toggleProduct } = useStore();
  const [editing, setEditing] = useState<Product | null>(null);
  const [adding, setAdding] = useState(false);
  const openingFields = [
    { key: "sku", label: "SKU", type: "text" as const, optional: true },
    { key: "factory", label: "Opening factory (ctn)", type: "number" as const },
    { key: "store", label: "Opening store (ctn)", type: "number" as const },
  ];
  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Products</h1>
        {role === "super_admin" && <button className="btn" onClick={() => setAdding(true)}>Add product</button>}
      </div>
      <p className="mb-3 text-sm text-slate-500">Set SKU and opening stock before daily use. Current stock is on the Stock page. A used product is hidden from new entries instead of being deleted.</p>
      <DataTable rows={products}
        columns={[
          { key: "name", label: "Product" },
          { key: "sku", label: "SKU" },
          { key: "factory", label: "Opening factory (ctn)" },
          { key: "store", label: "Opening store (ctn)" },
          { key: "active", label: "Active", format: v => v ? "Yes" : "No" },
        ]}
        actions={role === "super_admin" ? p => (
          <div className="flex gap-3">
            <button className="text-blue-700" onClick={() => setEditing(p)}>Edit</button>
            {!p.active && <button className="text-blue-700" onClick={async () => { const error = await toggleProduct(p.id, true); if (error) alert(error); }}>Show</button>}
            <button className="text-red-600" onClick={async () => {
              if (!confirm(`Remove ${p.name}? If it is used in sales, production, or deliveries, it will be hidden from new entries and the old records will stay.`)) return;
              const error = await deleteProduct(p.id);
              if (error) alert(error);
            }}>Remove</button>
          </div>
        ) : undefined} />
      {adding && (
        <Modal title="Add product" initial={{ factory: 0, store: 0 }}
          fields={[{ key: "name", label: "Product name", type: "text" }, ...openingFields]}
          validate={v => !v.name.trim() ? "Enter a product name." : products.some(p => p.name.toLowerCase() === v.name.trim().toLowerCase()) ? "That product name is already used." : wholeOpening(v.factory) ?? wholeOpening(v.store)}
          onClose={() => setAdding(false)}
          onSave={async v => { const error = await addProduct(v); if (!error) setAdding(false); return error; }} />
      )}
      {editing && (
        <Modal title={`Edit ${editing.name}`} initial={{ sku: editing.sku, factory: editing.factory, store: editing.store }}
          fields={openingFields}
          validate={v => wholeOpening(v.factory) ?? wholeOpening(v.store)}
          onClose={() => setEditing(null)}
          onSave={async v => { const error = await updateProduct(editing.id, v); if (!error) setEditing(null); return error; }} />
      )}
    </>
  );
}
