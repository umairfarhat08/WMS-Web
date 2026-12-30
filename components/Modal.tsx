"use client";
import { useI18n } from "@/lib/i18n";

export type Field = { key: string; label: string; type: "text" | "number" | "date" | "email" | "select"; options?: { value: string; label: string }[]; optional?: boolean };

export default function Modal({ title, fields, initial, validate, onSave, onClose, submitLabel }: {
  title: string; fields: Field[]; initial: Record<string, string | number>;
  validate?: (v: Record<string, string>) => string | null;
  onSave: (v: Record<string, string | number>) => void | string | null | Promise<void | string | null>;
  onClose: () => void; submitLabel?: string;
}) {
  const { t, errorText } = useI18n();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const error = fields.some(f => !f.optional && !String(v[f.key] ?? "").trim()) ? t("requiredFields") : validate?.(v);
    const box = form.querySelector("[role=alert]")!;
    if (error) { box.textContent = error; return; }
    const saveError = await onSave(Object.fromEntries(fields.map(f => [f.key, f.type === "number" ? Number(v[f.key] || 0) : v[f.key].trim()])));
    if (typeof saveError === "string" && saveError) box.textContent = errorText(saveError);
  }
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={submit} noValidate className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5">
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>
        {fields.map(f => (
          <label key={f.key} className="mb-3 block text-sm">
            {f.label}{f.optional ? ` (${t("optional")})` : ""}
            {f.type === "select" ? (
              <select name={f.key} defaultValue={initial[f.key] ?? ""} className="field mt-1">
                <option value="">{t("choose")}</option>
                {f.options!.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : <input name={f.key} type={f.type} step="any" defaultValue={initial[f.key] ?? ""} className="field mt-1" />}
          </label>
        ))}
        <p role="alert" className="mb-3 text-sm text-red-600" />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-plain" onClick={onClose}>{t("cancel")}</button>
          <button className="btn">{submitLabel ?? t("save")}</button>
        </div>
      </form>
    </div>
  );
}
