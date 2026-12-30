"use client";
import Records from "@/components/Records";
import { useStore } from "@/lib/store";
import { say, wholeNumber } from "@/lib/forms";
import { currencies } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

const options = (list: string[], label?: (value: string) => string) => list.map(x => ({ value: x, label: label ? label(x) : x }));

export default function Sales() {
  const { nameOf, productOptions } = useStore();
  const { t, n, locale, valueLabel } = useI18n();
  const money = (amount: number, currency: string) =>
    `${amount.toLocaleString(locale === "fa" ? "fa-IR" : "en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  return <Records table="sales" title={t("sales")}
    columns={[{ key: "date", label: t("date") }, { key: "product", label: t("product"), format: nameOf }, { key: "cartons", label: t("cartonsSoldCtn") }, { key: "customer", label: t("soldTo") }, { key: "invoice", label: t("invoiceShort") }, { key: "payment", label: t("payment"), format: v => valueLabel(String(v)) }, { key: "price", label: t("pricePerCtn"), format: v => n(Number(v)) }, { key: "currency", label: t("currency") }, { key: "amount", label: t("totalAmount"), format: (v, row) => money(Number(v), String(row?.currency ?? "")) }]}
    fields={[{ key: "date", label: t("date"), type: "date" }, { key: "product", label: t("product"), type: "select", options: productOptions }, { key: "cartons", label: t("cartonsSoldCtn"), type: "number" }, { key: "customer", label: t("soldTo"), type: "text" }, { key: "invoice", label: t("invoice"), type: "text" }, { key: "payment", label: t("paymentMethod"), type: "select", options: options(["Paid", "Loan"], valueLabel) }, { key: "currency", label: t("currency"), type: "select", options: options([...currencies]) }, { key: "price", label: t("pricePerCtn"), type: "number" }, { key: "notes", label: t("notes"), type: "text", optional: true }]}
    validate={v => say(t, wholeNumber(v.cartons)) ?? (Number(v.price) > 0 ? null : t("priceAbove"))} />;
}
