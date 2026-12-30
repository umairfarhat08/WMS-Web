import type { MessageKey } from "./messages";

export const wholeNumber = (v: string): MessageKey | null => Number.isInteger(Number(v)) && Number(v) > 0 ? null : "cartonsWhole";
export const rawError = (v: Record<string, string>): MessageKey | null => {
  const n = [v.khamira, v.plastic, v.rcarton].map(x => Number(x || 0));
  if (n.some(x => Number.isNaN(x) || x < 0)) return "qtyNegative";
  if (!Number.isInteger(n[2])) return "pcsWhole";
  return n.every(x => x === 0) ? "enterQty" : null;
};
export const materialFields: { key: string; label: MessageKey; type: "date" | "number" | "text"; optional?: boolean }[] = [
  { key: "date", label: "date", type: "date" },
  { key: "khamira", label: "khamiraKg", type: "number", optional: true },
  { key: "plastic", label: "plasticKg", type: "number", optional: true },
  { key: "rcarton", label: "rwCartonPcs", type: "number", optional: true },
  { key: "notes", label: "notes", type: "text", optional: true },
];
export const wholeOpening = (v: string): MessageKey | null => Number.isInteger(Number(v)) && Number(v) >= 0 ? null : "openingWhole";
export const say = (t: (key: MessageKey) => string, key: MessageKey | null) => key ? t(key) : null;
