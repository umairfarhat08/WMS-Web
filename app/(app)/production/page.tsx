"use client";
import Records from "@/components/Records";
import { useStore } from "@/lib/store";
import { rawError, say, wholeNumber } from "@/lib/forms";
import { useI18n } from "@/lib/i18n";

export default function Production() {
  const { nameOf, productOptions } = useStore();
  const { t } = useI18n();
  return <Records table="production" title={t("production")} totals={[{ key: "cartons", label: t("produced"), unit: t("ctn") }]}
    columns={[{ key: "date", label: t("date") }, { key: "product", label: t("product"), format: nameOf }, { key: "cartons", label: t("cartons") }, { key: "khamira", label: t("rwKhamiraKg") }, { key: "rcarton", label: t("rwCartonPcs") }, { key: "plastic", label: t("rwPlasticKg") }]}
    fields={[{ key: "date", label: t("date"), type: "date" }, { key: "product", label: t("product"), type: "select", options: productOptions }, { key: "cartons", label: t("cartonsProduced"), type: "number" }, { key: "khamira", label: t("khamiraUsed"), type: "number" }, { key: "rcarton", label: t("rwCartonUsed"), type: "number" }, { key: "plastic", label: t("plasticUsed"), type: "number" }, { key: "notes", label: t("notes"), type: "text", optional: true }]}
    validate={v => say(t, wholeNumber(v.cartons) ?? rawError(v))} />;
}
