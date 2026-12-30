"use client";
import { useI18n } from "@/lib/i18n";
import type { Locale } from "@/lib/messages";

export default function LanguageSwitch() {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-slate-500">{t("language")}</span>
      <select className="field !w-auto !py-1" value={locale} onChange={e => setLocale(e.target.value as Locale)} aria-label={t("language")}>
        <option value="en">{t("english")}</option>
        <option value="fa">{t("persian")}</option>
      </select>
    </label>
  );
}
