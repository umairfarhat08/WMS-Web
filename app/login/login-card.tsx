"use client";
import LanguageSwitch from "@/components/LanguageSwitch";
import { useI18n } from "@/lib/i18n";
import GoogleButton from "./google-button";

export default function LoginCard() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center">
        <div className="mb-4 flex justify-center"><LanguageSwitch /></div>
        <h1 className="text-xl font-semibold">{t("appName")}</h1>
        <p className="mt-2 mb-6 text-sm text-slate-500">{t("signInHint")}</p>
        <GoogleButton />
      </div>
    </div>
  );
}
