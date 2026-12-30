"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { materialFields, rawError, say } from "@/lib/forms";
import { ymd } from "@/lib/data";
import { useI18n } from "@/lib/i18n";

export default function Entry() {
  const { saveEntry } = useStore();
  const { t, errorText } = useI18n();
  const [message, setMessage] = useState({ ok: false, text: "" });
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const error = !v.date ? t("chooseDate") : say(t, rawError(v));
    if (error) return setMessage({ ok: false, text: error });
    const saveError = await saveEntry("materials", {
      date: v.date, khamira: Number(v.khamira || 0), plastic: Number(v.plastic || 0),
      rcarton: Number(v.rcarton || 0), notes: v.notes,
    });
    if (saveError) return setMessage({ ok: false, text: errorText(saveError) });
    form.reset();
    setMessage({ ok: true, text: t("savedAgain") });
  }
  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-5">
      <h1 className="mb-4 text-xl font-semibold">{t("newMaterialEntry")}</h1>
      {materialFields.map(f => (
        <label key={f.key} className="mb-3 block text-sm">{t(f.label)}
          <input name={f.key} type={f.type} step="any" min="0" defaultValue={f.key === "date" ? ymd() : ""} className="field mt-1 text-base" />
        </label>
      ))}
      <p role="status" className={`mb-3 text-sm ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</p>
      <button className="btn w-full">{t("saveEntry")}</button>
    </form>
  );
}
