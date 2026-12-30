"use client";
import Link from "next/link";
import LanguageSwitch from "@/components/LanguageSwitch";
import { useI18n } from "@/lib/i18n";

export default function DeniedCard() {
  const { t } = useI18n();
  return (
    <div className="p-10 text-center">
      <div className="mb-4 flex justify-center"><LanguageSwitch /></div>
      <h1 className="text-xl font-semibold">{t("accessDenied")}</h1>
      <p className="my-3">{t("accessDeniedHint")}</p>
      <Link className="text-blue-700 underline" href="/login">{t("backToSignIn")}</Link>
    </div>
  );
}
