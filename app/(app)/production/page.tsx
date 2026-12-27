"use client";
import Records from "@/components/Records";
import { useStore } from "@/lib/store";
import { wholeNumber, rawError } from "@/lib/forms";

export default function Production() {
  const { nameOf, productOptions } = useStore();
  return <Records table="production" title="Production" totals={[{ key: "cartons", label: "Produced", unit: "ctn" }]}
    columns={[{ key: "date", label: "Date" }, { key: "product", label: "Product", format: nameOf }, { key: "cartons", label: "Cartons (ctn)" }, { key: "khamira", label: "R.W Khamira (kg)" }, { key: "rcarton", label: "R.W Carton (pcs)" }, { key: "plastic", label: "R.W Plastic (kg)" }]}
    fields={[{ key: "date", label: "Date", type: "date" }, { key: "product", label: "Product", type: "select", options: productOptions }, { key: "cartons", label: "Cartons produced (ctn)", type: "number" }, { key: "khamira", label: "Khamira used (kg)", type: "number" }, { key: "rcarton", label: "R.W Carton used (pcs)", type: "number" }, { key: "plastic", label: "Plastic used (kg)", type: "number" }, { key: "notes", label: "Notes", type: "text", optional: true }]}
    validate={v => wholeNumber(v.cartons) ?? rawError(v)} />;
}
