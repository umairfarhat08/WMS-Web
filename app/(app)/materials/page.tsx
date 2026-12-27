"use client";
import Records from "@/components/Records";
import { materialFields, rawError } from "@/lib/forms";

export default function Materials() {
  return <Records table="materials" title="Raw Materials received" fields={materialFields} validate={rawError}
    totals={[{ key: "khamira", label: "Khamira", unit: "kg" }, { key: "plastic", label: "Plastic", unit: "kg" }, { key: "rcarton", label: "R.W Carton", unit: "pcs" }]}
    columns={[{ key: "date", label: "Date" }, { key: "khamira", label: "Khamira (kg)" }, { key: "plastic", label: "Plastic (kg)" }, { key: "rcarton", label: "R.W Carton (pcs)" }, { key: "by", label: "Entered by" }]} />;
}
