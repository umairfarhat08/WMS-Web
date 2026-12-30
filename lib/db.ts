import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuditEntry, ChangeRequest, Product, RawBalance, Role, Row, StockRequest, StockRow, Table, User } from "./data";
import { requestTable } from "./data";
import { num, stamp, text } from "./data";

type Values = Record<string, string | number>;

export function explain(error: { message?: string } | null) {
  const message = error?.message ?? "";
  if (/not enough stock/i.test(message)) return "This entry was blocked because there isn't enough stock.";
  if (/not enough raw material/i.test(message)) return "This entry was blocked because there isn't enough raw material.";
  if (/this edit has not been approved/i.test(message)) return "This edit has not been approved.";
  if (/allowed_users_email_key|duplicate key value/i.test(message) && /email/i.test(message)) return "That email is already listed.";
  if (/products_sku_key|duplicate key value/i.test(message) && /sku/i.test(message)) return "That SKU is already used.";
  if (/products_name_key|duplicate key value/i.test(message) && /name/i.test(message)) return "That product name is already used.";
  if (/one_open_request/i.test(message)) return "There is already an open request of this type for that entry.";
  if (/row-level security/i.test(message)) return "You cannot make that change.";
  if (/this product is not available/i.test(message)) return "This product is hidden and cannot be used in a new entry.";
  if (/only sale manager can request factory stock/i.test(message)) return "Only Sale Manager can request factory stock.";
  if (/this stock request cannot be changed that way/i.test(message)) return "This stock request cannot be changed that way.";
  if (/this delivery belongs to a factory stock request/i.test(message)) return "This delivery belongs to a factory stock request. Super Admin can delete the request instead.";
  return message || "Could not save. Try again.";
}

const blank = (value: string | number | undefined) => {
  const textValue = text(value).trim();
  return textValue ? textValue : null;
};

export function toRow(table: Table, raw: Record<string, unknown>): Row {
  const shared = {
    id: text(raw.id),
    date: text(raw.entry_date),
    notes: text(raw.notes),
    by: text(raw.created_by_email),
    at: stamp(raw.created_at),
    editedBy: text(raw.updated_by_email),
    editedAt: stamp(raw.updated_at),
  };
  if (table === "materials") {
    return { ...shared, khamira: num(raw.khamira_kg), plastic: num(raw.plastic_kg), rcarton: num(raw.rcarton_pcs) };
  }
  const product = { product: text(raw.product_id), cartons: num(raw.cartons) };
  if (table === "sales") {
    return {
      ...shared, ...product, customer: text(raw.customer), invoice: text(raw.invoice_no),
      payment: text(raw.payment), currency: text(raw.currency), price: num(raw.price),
      amount: num(raw.cartons) * num(raw.price),
    };
  }
  if (table === "production") {
    return { ...shared, ...product, khamira: num(raw.khamira_kg), plastic: num(raw.plastic_kg), rcarton: num(raw.rcarton_pcs) };
  }
  return { ...shared, ...product, status: text(raw.status), reference: text(raw.reference), reason: text(raw.reason) };
}

export function toDb(table: Table, values: Values) {
  const notes = blank(values.notes);
  if (table === "materials") {
    return {
      entry_date: text(values.date),
      khamira_kg: num(values.khamira),
      plastic_kg: num(values.plastic),
      rcarton_pcs: num(values.rcarton),
      notes,
    };
  }
  const shared = { entry_date: text(values.date), product_id: text(values.product), cartons: num(values.cartons), notes };
  if (table === "sales") {
    return {
      ...shared, customer: text(values.customer), invoice_no: text(values.invoice),
      payment: text(values.payment), currency: text(values.currency), price: num(values.price),
    };
  }
  if (table === "production") {
    return { ...shared, khamira_kg: num(values.khamira), plastic_kg: num(values.plastic), rcarton_pcs: num(values.rcarton) };
  }
  return { ...shared, status: text(values.status), reference: blank(values.reference), reason: blank(values.reason) };
}

const dbTable = (table: Table) => (table === "moves" ? "movements" : table);

async function rows(supabase: SupabaseClient, table: Table) {
  const pageSize = 1000;
  const all: Record<string, unknown>[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from(dbTable(table))
      .select("*")
      .order("entry_date", { ascending: false })
      .order("id", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw new Error(explain(error));
    all.push(...(data ?? []));
    if (!data || data.length < pageSize) break;
  }
  return all.map(row => toRow(table, row));
}

export async function loadData(supabase: SupabaseClient, role: Role) {
  const seesProducts = role !== "employee";
  const seesStock = role === "super_admin" || role === "admin" || role === "sale_manager";
  const seesRaw = role === "super_admin" || role === "admin" || role === "factory_manager";
  const seesSales = seesStock;
  const seesProduction = role === "super_admin" || role === "admin" || role === "factory_manager";
  const seesMaterials = seesProduction;
  const seesMoves = role !== "employee";
  const seesUsers = role === "super_admin";
  const seesRequests = role === "super_admin" || role === "sale_manager" || role === "factory_manager";
  const seesStockRequests = seesRequests;
  const seesHistory = role === "super_admin";

  const [products, stock, raw, sales, production, materials, moves, users, requests, stockRequests, history] = await Promise.all([
    seesProducts ? productsOf(supabase) : Promise.resolve([] as Product[]),
    seesStock ? stockOf(supabase) : Promise.resolve([] as StockRow[]),
    seesRaw ? rawOf(supabase) : Promise.resolve({ khamira: 0, plastic: 0, rcarton: 0 } satisfies RawBalance),
    seesSales ? rows(supabase, "sales") : Promise.resolve([] as Row[]),
    seesProduction ? rows(supabase, "production") : Promise.resolve([] as Row[]),
    seesMaterials ? rows(supabase, "materials") : Promise.resolve([] as Row[]),
    seesMoves ? rows(supabase, "moves") : Promise.resolve([] as Row[]),
    seesUsers ? usersOf(supabase) : Promise.resolve([] as User[]),
    seesRequests ? requestsOf(supabase) : Promise.resolve([] as ChangeRequest[]),
    seesStockRequests ? stockRequestsOf(supabase) : Promise.resolve([] as StockRequest[]),
    seesHistory ? historyOf(supabase) : Promise.resolve([] as AuditEntry[]),
  ]);

  return { products, stock, raw, sales, production, materials, moves, users, requests, stockRequests, history };
}

async function productsOf(supabase: SupabaseClient): Promise<Product[]> {
  const { data, error } = await supabase.from("products").select("id,name,sku,opening_factory,opening_store,active").order("name");
  if (error) throw new Error(explain(error));
  return (data ?? []).map(row => ({
    id: text(row.id), name: text(row.name), sku: text(row.sku),
    factory: num(row.opening_factory), store: num(row.opening_store),
    active: row.active !== false,
  }));
}

async function stockOf(supabase: SupabaseClient): Promise<StockRow[]> {
  const { data, error } = await supabase.rpc("stock_summary");
  if (error) throw new Error(explain(error));
  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: text(row.product_id), name: text(row.name), sku: text(row.sku),
    factory: num(row.factory), store: num(row.store), total: num(row.total),
  })).sort((a: StockRow, b: StockRow) => a.name.localeCompare(b.name));
}

async function rawOf(supabase: SupabaseClient): Promise<RawBalance> {
  const { data, error } = await supabase.rpc("raw_balance");
  const row = Array.isArray(data) ? data[0] : data;
  if (error) throw new Error(explain(error));
  if (!row) return { khamira: 0, plastic: 0, rcarton: 0 };
  return { khamira: num(row.khamira_kg), plastic: num(row.plastic_kg), rcarton: num(row.rcarton_pcs) };
}

async function usersOf(supabase: SupabaseClient): Promise<User[]> {
  const { data, error } = await supabase.from("allowed_users").select("id,email,role,active").order("email");
  if (error) throw new Error(explain(error));
  return (data ?? []).map(row => ({ id: text(row.id), email: text(row.email), role: row.role as Role, active: Boolean(row.active) }));
}

async function pageAll(supabase: SupabaseClient, table: string, columns: string, order: string) {
  const pageSize = 1000;
  const all: Record<string, unknown>[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.from(table).select(columns).order(order, { ascending: false }).order("id", { ascending: false }).range(from, from + pageSize - 1);
    if (error) throw new Error(explain(error));
    all.push(...((data ?? []) as unknown as Record<string, unknown>[]));
    if (!data || data.length < pageSize) break;
  }
  return all;
}

async function requestsOf(supabase: SupabaseClient): Promise<ChangeRequest[]> {
  const data = await pageAll(supabase, "change_requests", "id,kind,table_name,row_id,reason,status,requested_by_email,requested_at,decided_by_email,decided_at,used_at", "requested_at");
  return data.map(row => ({
    id: text(row.id), kind: text(row.kind), table: text(row.table_name), rowId: text(row.row_id),
    reason: text(row.reason), status: text(row.status), by: text(row.requested_by_email), at: stamp(row.requested_at),
    decidedBy: text(row.decided_by_email), decidedAt: stamp(row.decided_at), usedAt: stamp(row.used_at),
  }));
}

async function stockRequestsOf(supabase: SupabaseClient): Promise<StockRequest[]> {
  const data = await pageAll(supabase, "stock_requests", "id,entry_date,product_id,cartons,notes,status,movement_id,requested_by_email,requested_at,acknowledged_by_email,acknowledged_at,sent_by_email,sent_at", "requested_at");
  return data.map(row => ({
    id: text(row.id), date: text(row.entry_date), product: text(row.product_id), cartons: num(row.cartons),
    notes: text(row.notes), status: text(row.status), movementId: text(row.movement_id),
    by: text(row.requested_by_email), at: stamp(row.requested_at),
    acknowledgedBy: text(row.acknowledged_by_email), acknowledgedAt: stamp(row.acknowledged_at),
    sentBy: text(row.sent_by_email), sentAt: stamp(row.sent_at),
  }));
}

async function historyOf(supabase: SupabaseClient): Promise<AuditEntry[]> {
  const data = await pageAll(supabase, "audit_log", "id,table_name,row_id,action,old_data,new_data,actor_email,request_id,at", "at");
  return data.map(row => ({
    id: text(row.id), table: text(row.table_name), rowId: text(row.row_id), action: text(row.action),
    oldData: (row.old_data as Record<string, unknown> | null) ?? null,
    newData: (row.new_data as Record<string, unknown> | null) ?? null,
    by: text(row.actor_email), requestId: text(row.request_id), at: stamp(row.at),
  }));
}

export async function saveRow(supabase: SupabaseClient, table: Table, values: Values, id?: string, readBack = true) {
  const payload = toDb(table, values) as Record<string, string | number | null>;
  const query = supabase.from(dbTable(table));
  const result = id
    ? await query.update(payload).eq("id", id)
    : readBack
      ? await query.insert(payload).select("id")
      : await query.insert(payload);
  return result.error ? explain(result.error) : null;
}

export async function deleteRow(supabase: SupabaseClient, table: Table, id: string) {
  const { error, count } = await supabase.from(dbTable(table)).delete({ count: "exact" }).eq("id", id);
  if (error) return explain(error);
  return count === 0 ? "That record is already gone." : null;
}

export async function createRequest(supabase: SupabaseClient, table: Table, rowId: string, kind: "edit" | "delete", reason: string) {
  const { error } = await supabase.from("change_requests").insert({
    kind, table_name: requestTable(table), row_id: rowId, reason: reason.trim(),
  });
  return error ? explain(error) : null;
}

export async function createStockRequest(supabase: SupabaseClient, values: Values) {
  const { error } = await supabase.from("stock_requests").insert({
    entry_date: text(values.date),
    product_id: text(values.product),
    cartons: num(values.cartons),
    notes: blank(values.notes),
  });
  return error ? explain(error) : null;
}

export async function advanceStockRequest(supabase: SupabaseClient, id: string, status: "acknowledged" | "sent") {
  const from = status === "acknowledged" ? "requested" : "acknowledged";
  const { data, error } = await supabase.from("stock_requests").update({ status }).eq("id", id).eq("status", from).select("id");
  if (error) return explain(error);
  return data?.length ? null : "This stock request is no longer waiting for that step.";
}

export async function removeStockRequest(supabase: SupabaseClient, id: string) {
  const { error, count } = await supabase.from("stock_requests").delete({ count: "exact" }).eq("id", id);
  if (error) return explain(error);
  return count === 0 ? "That request is already gone." : null;
}

export async function decideRequest(supabase: SupabaseClient, id: string, status: "approved" | "rejected") {
  const { data, error } = await supabase.from("change_requests").update({ status }).eq("id", id).eq("status", "pending").select("id");
  if (error) return explain(error);
  return data?.length ? null : "This request is no longer pending.";
}

export async function saveUser(supabase: SupabaseClient, values: Values) {
  const { error } = await supabase.from("allowed_users").insert({
    email: text(values.email).trim().toLowerCase(),
    role: text(values.role),
    active: true,
  });
  return error ? explain(error) : null;
}

export async function setUserActive(supabase: SupabaseClient, id: string, active: boolean) {
  const { error } = await supabase.from("allowed_users").update({ active }).eq("id", id);
  return error ? explain(error) : null;
}

export async function removeUser(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from("allowed_users").delete().eq("id", id);
  return error ? explain(error) : null;
}

export async function saveProduct(supabase: SupabaseClient, id: string, values: Values) {
  const sku = blank(values.sku);
  const { error } = await supabase.from("products").update({
    sku,
    opening_factory: Math.max(0, Math.round(num(values.factory))),
    opening_store: Math.max(0, Math.round(num(values.store))),
  }).eq("id", id);
  return error ? explain(error) : null;
}

export async function addProduct(supabase: SupabaseClient, values: Values) {
  const { error } = await supabase.from("products").insert({
    name: text(values.name).trim(),
    sku: blank(values.sku),
    opening_factory: Math.max(0, Math.round(num(values.factory))),
    opening_store: Math.max(0, Math.round(num(values.store))),
  });
  return error ? explain(error) : null;
}

export async function setProductActive(supabase: SupabaseClient, id: string, active: boolean) {
  const { data, error } = await supabase.from("products").update({ active }).eq("id", id).select("id");
  if (error) return explain(error);
  return data?.length ? null : "That product is already gone.";
}

export async function removeProduct(supabase: SupabaseClient, id: string) {
  const { error, count } = await supabase.from("products").delete({ count: "exact" }).eq("id", id);
  if (!error) return count === 0 ? "That product is already gone." : null;
  if (/foreign key|violates foreign key constraint/i.test(error.message ?? "")) {
    return setProductActive(supabase, id, false);
  }
  return explain(error);
}
