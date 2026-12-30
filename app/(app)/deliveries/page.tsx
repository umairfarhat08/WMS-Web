"use client";
import Records from "@/components/Records";
import { useStore } from "@/lib/store";
import { say, wholeNumber } from "@/lib/forms";
import { moveTypes } from "@/lib/permissions";
import { useI18n } from "@/lib/i18n";

export default function Deliveries() {
  const { role, nameOf, productOptions } = useStore();
  const { t, valueLabel } = useI18n();
  const types = moveTypes(role);
  return <Records table="moves" title={t("deliveries")} initial={types.length === 1 ? { status: types[0] } : undefined}
    columns={[{ key: "date", label: t("date") }, { key: "status", label: t("status"), format: v => valueLabel(String(v)) }, { key: "product", label: t("product"), format: nameOf }, { key: "cartons", label: t("cartons") }, { key: "reference", label: t("slip") }, { key: "reason", label: t("returnReason") }, { key: "by", label: t("enteredBy") }]}
    fields={[{ key: "date", label: t("date"), type: "date" }, { key: "status", label: t("statusMove"), type: "select", options: types.map(x => ({ value: x, label: valueLabel(x) })) }, { key: "product", label: t("product"), type: "select", options: productOptions }, { key: "cartons", label: t("cartons"), type: "number" }, { key: "reference", label: t("slip"), type: "text", optional: true }, { key: "reason", label: t("returnReason"), type: "text", optional: true }, { key: "notes", label: t("notes"), type: "text", optional: true }]}
    validate={v => say(t, wholeNumber(v.cartons))} />;
}
