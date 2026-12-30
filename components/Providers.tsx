"use client";
import { LanguageProvider } from "@/lib/i18n";
import type { Locale } from "@/lib/messages";

export default function Providers({ children, initialLocale }: { children: React.ReactNode; initialLocale: Locale }) {
  return <LanguageProvider initialLocale={initialLocale}>{children}</LanguageProvider>;
}
