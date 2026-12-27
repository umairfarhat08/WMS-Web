export const wholeNumber = (v: string) => Number.isInteger(Number(v)) && Number(v) > 0 ? null : "Cartons must be a whole number above 0.";
export const rawError = (v: Record<string, string>) => {
  const n = [v.khamira, v.plastic, v.rcarton].map(x => Number(x || 0));
  if (n.some(x => Number.isNaN(x) || x < 0)) return "Quantities cannot be negative.";
  if (!Number.isInteger(n[2])) return "Cartons (pcs) must be a whole number.";
  return n.every(x => x === 0) ? "Enter at least one quantity." : null;
};
export const materialFields = [
  { key: "date", label: "Date", type: "date" as const },
  { key: "khamira", label: "Khamira (kg)", type: "number" as const, optional: true },
  { key: "plastic", label: "Plastic (kg)", type: "number" as const, optional: true },
  { key: "rcarton", label: "R.W Carton (pcs)", type: "number" as const, optional: true },
  { key: "notes", label: "Notes", type: "text" as const, optional: true },
];
export const wholeOpening = (v: string) => Number.isInteger(Number(v)) && Number(v) >= 0 ? null : "Opening stock must be a whole number, 0 or more.";
