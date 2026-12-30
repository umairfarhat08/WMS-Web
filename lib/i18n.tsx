"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { locales, messages, type Locale, type MessageKey } from "./messages";
import type { Role } from "./data";

const KEY = "nabmaya-lang";
type Vars = Record<string, string | number>;
type I18n = {
  locale: Locale;
  dir: "ltr" | "rtl";
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, vars?: Vars) => string;
  n: (value: number) => string;
  roleLabel: (role: Role) => string;
  valueLabel: (value: string) => string;
  errorText: (message: string) => string;
};

const Ctx = createContext<I18n>(null!);
export const useI18n = () => useContext(Ctx);

const roleKey: Record<Role, MessageKey> = {
  super_admin: "superAdmin", admin: "admin", sale_manager: "saleManager",
  factory_manager: "factoryManager", employee: "employee",
};

const valueKey: Record<string, MessageKey> = {
  Paid: "paid", Loan: "loan", Delivery: "delivery", Return: "return",
  edit: "kindEdit", delete: "kindDelete", pending: "pending", approved: "approved",
  rejected: "rejected", used: "used", INSERT: "insert", UPDATE: "update", DELETE: "deleteAction",
  requested: "waiting", acknowledged: "acknowledged", sent: "sent",
};

const errorKey: Record<string, MessageKey> = {
  "This entry was blocked because there isn't enough stock.": "errStock",
  "This entry was blocked because there isn't enough raw material.": "errRaw",
  "This edit has not been approved.": "errEditApproved",
  "That email is already listed.": "errEmailListed",
  "That SKU is already used.": "errSkuUsed",
  "That product name is already used.": "errNameUsed",
  "There is already an open request of this type for that entry.": "errOpenRequest",
  "You cannot make that change.": "errCannotChange",
  "This product is hidden and cannot be used in a new entry.": "errProductHidden",
  "Only Sale Manager can request factory stock.": "errSaleOnly",
  "This stock request cannot be changed that way.": "errStockRequestChange",
  "This delivery belongs to a factory stock request. Super Admin can delete the request instead.": "errLinkedDelivery",
  "Could not save. Try again.": "errSave",
  "Could not load data.": "errLoad",
  "That record is already gone.": "errRecordGone",
  "This stock request is no longer waiting for that step.": "errStockRequestStep",
  "That request is already gone.": "errRequestGone",
  "This request is no longer pending.": "errRequestPending",
  "That product is already gone.": "errProductGone",
};

function readLocale(): Locale {
  try {
    const saved = localStorage.getItem(KEY);
    if (locales.includes(saved as Locale)) return saved as Locale;
  } catch { /* ignore */ }
  const match = document.cookie.match(/(?:^|; )nabmaya-lang=(en|fa)(?:;|$)/);
  return match ? match[1] as Locale : "en";
}

function applyLocale(locale: Locale) {
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "fa" ? "rtl" : "ltr";
}

function saveLocale(locale: Locale) {
  try { localStorage.setItem(KEY, locale); } catch { /* ignore */ }
  document.cookie = `${KEY}=${locale};path=/;max-age=31536000;samesite=lax`;
}

export function LanguageProvider({ children, initialLocale }: { children: React.ReactNode; initialLocale: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const next = readLocale();
    setLocaleState(next);
    applyLocale(next);
    saveLocale(next);
  }, []);

  const value = useMemo<I18n>(() => {
    const t = (key: MessageKey, vars?: Vars) => {
      let text: string = messages[locale][key] ?? messages.en[key] ?? key;
      if (vars) for (const [name, part] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, String(part));
      return text;
    };
    return {
      locale,
      dir: locale === "fa" ? "rtl" : "ltr",
      setLocale: next => {
        setLocaleState(next);
        applyLocale(next);
        saveLocale(next);
      },
      t,
      n: value => value.toLocaleString(locale === "fa" ? "fa-IR" : "en"),
      roleLabel: role => t(roleKey[role]),
      valueLabel: text => valueKey[text] ? t(valueKey[text]) : text,
      errorText: message => errorKey[message] ? t(errorKey[message]) : message,
    };
  }, [locale]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
