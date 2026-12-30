import { requestTable, type ChangeRequest, type Role, type Row, type Table } from "./data";

export const roles: Record<Role, string> = {
  super_admin: "Super Admin", admin: "Admin", sale_manager: "Sale Manager",
  factory_manager: "Factory Manager", employee: "Employee",
};

export const pages: { path: string; label: string; roles: Role[] }[] = [
  { path: "/", label: "Dashboard", roles: ["super_admin", "admin", "sale_manager", "factory_manager"] },
  { path: "/entry", label: "New Raw Material", roles: ["employee"] },
  { path: "/products", label: "Products", roles: ["super_admin", "admin"] },
  { path: "/stock", label: "Stock", roles: ["super_admin", "admin", "sale_manager"] },
  { path: "/sales", label: "Sales", roles: ["super_admin", "admin", "sale_manager"] },
  { path: "/production", label: "Production", roles: ["super_admin", "admin", "factory_manager"] },
  { path: "/deliveries", label: "Deliveries & Returns", roles: ["super_admin", "admin", "sale_manager", "factory_manager"] },
  { path: "/materials", label: "Raw Materials", roles: ["super_admin", "admin", "factory_manager"] },
  { path: "/requests", label: "Requests", roles: ["super_admin", "sale_manager", "factory_manager"] },
  { path: "/stock-requests", label: "Stock requests", roles: ["super_admin", "sale_manager", "factory_manager"] },
  { path: "/users", label: "Users", roles: ["super_admin"] },
];
export const home = (role: Role) => (role === "employee" ? "/entry" : "/");
export const canOpen = (role: Role, path: string) => pages.find(p => p.path === path)?.roles.includes(role) ?? false;

const editors: Record<Table, Role[]> = {
  sales: ["super_admin", "sale_manager"],
  production: ["super_admin", "factory_manager"],
  materials: ["super_admin"],
  moves: ["super_admin", "sale_manager", "factory_manager"],
};
export const canAdd = (role: Role, table: Table) => editors[table].includes(role);
// Factory Manager records deliveries, Sale Manager records returns.
export const moveTypes = (role: Role) => role === "super_admin" ? ["Delivery", "Return"] : role === "sale_manager" ? ["Return"] : role === "factory_manager" ? ["Delivery"] : [];
export const canEditRow = (role: Role, table: Table, row: Row) =>
  role === "super_admin" && (table !== "moves" || moveTypes(role).includes(String(row.status)));
export const ownsSheetRow = (role: Role, table: Table, row: Row) => {
  if (table === "sales") return role === "sale_manager";
  if (table === "production") return role === "factory_manager";
  if (table === "moves") return (role === "sale_manager" || role === "factory_manager") && moveTypes(role).includes(String(row.status));
  return false;
};
export const openRequest = (requests: ChangeRequest[], table: Table, rowId: string, kind: string) =>
  requests.find(r => r.table === requestTable(table) && r.rowId === rowId && r.kind === kind && (r.status === "pending" || r.status === "approved"));
export const canRequestEdit = (role: Role, table: Table, row: Row, requests: ChangeRequest[]) =>
  ownsSheetRow(role, table, row) && !openRequest(requests, table, row.id, "edit");
export const canRequestDelete = (role: Role, table: Table, row: Row, requests: ChangeRequest[]) =>
  role === "sale_manager" && ownsSheetRow(role, table, row) && !openRequest(requests, table, row.id, "delete");
export const canUseApprovedEdit = (role: Role, table: Table, row: Row, requests: ChangeRequest[]) =>
  ownsSheetRow(role, table, row) && openRequest(requests, table, row.id, "edit")?.status === "approved";
export const canFilterDates = (role: Role) => role === "super_admin" || role === "admin";
export const canSeeSalesMoney = (role: Role) => role === "super_admin" || role === "admin" || role === "sale_manager";
export const canRequestFactoryStock = (role: Role) => role === "sale_manager";
export const canAdvanceStockRequest = (role: Role) => role === "super_admin" || role === "factory_manager";
