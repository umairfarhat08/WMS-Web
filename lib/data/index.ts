export type Role = "super_admin" | "admin" | "sale_manager" | "factory_manager" | "employee";
export type Product = { id: string; name: string; sku: string; factory: number; store: number; active: boolean };
export type StockRow = { id: string; name: string; sku: string; factory: number; store: number; total: number };
export type RawBalance = { khamira: number; plastic: number; rcarton: number };
export type Row = { id: string } & Record<string, string | number>;
export type Table = "sales" | "production" | "materials" | "moves";
export type ChangeRequest = {
  id: string; kind: string; table: string; rowId: string; reason: string;
  status: string; by: string; at: string; decidedBy: string; decidedAt: string; usedAt: string;
};
export type AuditEntry = {
  id: string; table: string; rowId: string; action: string;
  oldData: Record<string, unknown> | null; newData: Record<string, unknown> | null;
  by: string; requestId: string; at: string;
};
export type User = { id: string; email: string; role: Role; active: boolean };
export type StockRequest = {
  id: string; date: string; product: string; cartons: number; notes: string; status: string;
  movementId: string; by: string; at: string; acknowledgedBy: string; acknowledgedAt: string; sentBy: string; sentAt: string;
};

export const requestTable = (table: Table) => (table === "moves" ? "movements" : table);

export const currencies = ["USD", "AFN", "IRR", "PKR", "EUR"] as const;
export type Currency = (typeof currencies)[number];

export const saleAmount = (row: Row) => num(row.cartons) * num(row.price);

export const formatMoney = (amount: number, currency: string) =>
  `${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

export function moneyByCurrency(rows: Row[], loansOnly = false) {
  const totals = Object.fromEntries(currencies.map(code => [code, 0])) as Record<Currency, number>;
  for (const row of rows) {
    if (loansOnly && row.payment !== "Loan") continue;
    const code = String(row.currency) as Currency;
    if (code in totals) totals[code] += saleAmount(row);
  }
  return totals;
}

export const ymd = (daysAgo = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString("en-CA");
};

export const stamp = (value: unknown) => {
  if (!value) return "";
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString("sv-SE").slice(0, 16);
};

export const num = (value: unknown) => {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
};

export const text = (value: unknown) => (value == null ? "" : String(value));
