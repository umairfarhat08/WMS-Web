"use client";
import Records from "@/components/Records";
import { materialFields, rawError, say } from "@/lib/forms";
import { useI18n } from "@/lib/i18n";

export default function Materials() {
  const { t } = useI18n();
  return <Records table="materials" title={t("materialsReceived")} fields={materialFields.map(f => ({ ...f, label: t(f.label) }))} validate={v => say(t, rawError(v))}
    totals={[{ key: "khamira", label: t("khamira"), unit: t("kg") }, { key: "plastic", label: t("plastic"), unit: t("kg") }, { key: "rcarton", label: t("rwCarton"), unit: t("pcs") }]}
    columns={[{ key: "date", label: t("date") }, { key: "khamira", label: t("khamiraKg") }, { key: "plastic", label: t("plasticKg") }, { key: "rcarton", label: t("rwCartonPcs") }, { key: "by", label: t("enteredBy") }]} />;
}
