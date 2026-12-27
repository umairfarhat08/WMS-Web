"use client";
import Records from "@/components/Records";
import { useStore } from "@/lib/store";
import { wholeNumber } from "@/lib/forms";
import { moveTypes } from "@/lib/permissions";

export default function Deliveries() {
  const { role, nameOf, productOptions } = useStore();
  const types = moveTypes(role);
  return <Records table="moves" title="Deliveries & Returns" initial={types.length === 1 ? { status: types[0] } : undefined}
    columns={[{ key: "date", label: "Date" }, { key: "status", label: "Status" }, { key: "product", label: "Product", format: nameOf }, { key: "cartons", label: "Cartons (ctn)" }, { key: "reference", label: "Slip / vehicle #" }, { key: "reason", label: "Return reason" }, { key: "by", label: "Entered by" }]}
    fields={[{ key: "date", label: "Date", type: "date" }, { key: "status", label: "Status (Delivery: factory to store, Return: store to factory)", type: "select", options: types.map(x => ({ value: x, label: x })) }, { key: "product", label: "Product", type: "select", options: productOptions }, { key: "cartons", label: "Cartons (ctn)", type: "number" }, { key: "reference", label: "Slip / vehicle #", type: "text", optional: true }, { key: "reason", label: "Return reason", type: "text", optional: true }, { key: "notes", label: "Notes", type: "text", optional: true }]}
    validate={v => wholeNumber(v.cartons)} />;
}
