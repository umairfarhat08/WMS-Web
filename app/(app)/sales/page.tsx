"use client";
import Records from "@/components/Records";
import { useStore } from "@/lib/store";
import { wholeNumber } from "@/lib/forms";
import { currencies, formatMoney } from "@/lib/data";

const options = (list: string[]) => list.map(x => ({ value: x, label: x }));

export default function Sales() {
  const { nameOf, productOptions } = useStore();
  return <Records table="sales" title="Sales"
    columns={[{ key: "date", label: "Date" }, { key: "product", label: "Product", format: nameOf }, { key: "cartons", label: "Cartons sold (ctn)" }, { key: "customer", label: "Sold to" }, { key: "invoice", label: "Inv #" }, { key: "payment", label: "Payment" }, { key: "price", label: "Price per ctn", format: v => Number(v).toLocaleString() }, { key: "currency", label: "Currency" }, { key: "amount", label: "Total amount", format: (v, row) => formatMoney(Number(v), String(row?.currency ?? "")) }]}
    fields={[{ key: "date", label: "Date", type: "date" }, { key: "product", label: "Product", type: "select", options: productOptions }, { key: "cartons", label: "Cartons sold (ctn)", type: "number" }, { key: "customer", label: "Sold to", type: "text" }, { key: "invoice", label: "Invoice #", type: "text" }, { key: "payment", label: "Payment method", type: "select", options: options(["Paid", "Loan"]) }, { key: "currency", label: "Currency", type: "select", options: options([...currencies]) }, { key: "price", label: "Price per ctn", type: "number" }, { key: "notes", label: "Notes", type: "text", optional: true }]}
    validate={v => wholeNumber(v.cartons) ?? (Number(v.price) > 0 ? null : "Price must be above 0.")} />;
}
