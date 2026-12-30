"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { addProduct, advanceStockRequest, createRequest, createStockRequest, decideRequest, deleteRow, loadData, removeProduct, removeStockRequest, saveProduct, saveRow, saveUser, setProductActive, setUserActive, removeUser } from "@/lib/db";
import type { AuditEntry, ChangeRequest, Product, RawBalance, Role, Row, StockRequest, StockRow, Table, User } from "./data";
import { useI18n } from "./i18n";

type Store = {
  role: Role;
  loading: boolean;
  loadError: string;
  products: Product[];
  stock: StockRow[];
  raw: RawBalance;
  sales: Row[];
  production: Row[];
  materials: Row[];
  moves: Row[];
  users: User[];
  requests: ChangeRequest[];
  stockRequests: StockRequest[];
  history: AuditEntry[];
  nameOf: (id: string | number) => string;
  productOptions: { value: string; label: string }[];
  productChoices: (currentId?: string) => { value: string; label: string }[];
  reload: () => Promise<void>;
  saveEntry: (table: Table, values: Record<string, string | number>, id?: string) => Promise<string | null>;
  removeEntry: (table: Table, id: string) => Promise<string | null>;
  addUser: (values: Record<string, string | number>) => Promise<string | null>;
  toggleUser: (id: string, active: boolean) => Promise<string | null>;
  deleteUser: (id: string) => Promise<string | null>;
  updateProduct: (id: string, values: Record<string, string | number>) => Promise<string | null>;
  addProduct: (values: Record<string, string | number>) => Promise<string | null>;
  deleteProduct: (id: string) => Promise<string | null>;
  toggleProduct: (id: string, active: boolean) => Promise<string | null>;
  requestChange: (table: Table, rowId: string, kind: "edit" | "delete", reason: string) => Promise<string | null>;
  decideRequest: (id: string, status: "approved" | "rejected") => Promise<string | null>;
  requestFactoryStock: (values: Record<string, string | number>) => Promise<string | null>;
  advanceStockRequest: (id: string, status: "acknowledged" | "sent") => Promise<string | null>;
  deleteStockRequest: (id: string) => Promise<string | null>;
};

const emptyRaw: RawBalance = { khamira: 0, plastic: 0, rcarton: 0 };
const Ctx = createContext<Store>(null!);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children, role }: { children: React.ReactNode; role: Role }) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [stock, setStock] = useState<StockRow[]>([]);
  const [raw, setRaw] = useState<RawBalance>(emptyRaw);
  const [sales, setSales] = useState<Row[]>([]);
  const [production, setProduction] = useState<Row[]>([]);
  const [materials, setMaterials] = useState<Row[]>([]);
  const [moves, setMoves] = useState<Row[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [requests, setRequests] = useState<ChangeRequest[]>([]);
  const [stockRequests, setStockRequests] = useState<StockRequest[]>([]);
  const [history, setHistory] = useState<AuditEntry[]>([]);

  async function reload() {
    try {
      const data = await loadData(createClient(), role);
      setProducts(data.products);
      setStock(data.stock);
      setRaw(data.raw);
      setSales(data.sales);
      setProduction(data.production);
      setMaterials(data.materials);
      setMoves(data.moves);
      setUsers(data.users);
      setRequests(data.requests);
      setStockRequests(data.stockRequests);
      setHistory(data.history);
      setLoadError("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load data.");
    }
    setLoading(false);
  }

  useEffect(() => { void reload(); }, [role]);

  const nameOf = (id: string | number) => products.find(p => p.id === id)?.name ?? String(id);
  const productChoices = (currentId?: string) => products
    .filter(p => p.active || p.id === currentId)
    .map(p => ({ value: p.id, label: p.active ? p.name : `${p.name} (${t("hidden")})` }));
  const productOptions = productChoices();

  async function after(error: Promise<string | null>) {
    const message = await error;
    if (!message) await reload();
    return message;
  }

  const value: Store = {
    role, loading, loadError, products, stock, raw, sales, production, materials, moves, users, requests, stockRequests, history,
    nameOf, productOptions, productChoices, reload,
    saveEntry: (table, values, id) => after(saveRow(createClient(), table, values, id, role !== "employee")),
    removeEntry: (table, id) => after(deleteRow(createClient(), table, id)),
    addUser: values => after(saveUser(createClient(), values)),
    toggleUser: (id, active) => after(setUserActive(createClient(), id, active)),
    deleteUser: id => after(removeUser(createClient(), id)),
    updateProduct: (id, values) => after(saveProduct(createClient(), id, values)),
    addProduct: values => after(addProduct(createClient(), values)),
    deleteProduct: id => after(removeProduct(createClient(), id)),
    toggleProduct: (id, active) => after(setProductActive(createClient(), id, active)),
    requestChange: (table, rowId, kind, reason) => after(createRequest(createClient(), table, rowId, kind, reason)),
    decideRequest: (id, status) => after(decideRequest(createClient(), id, status)),
    requestFactoryStock: values => after(createStockRequest(createClient(), values)),
    advanceStockRequest: (id, status) => after(advanceStockRequest(createClient(), id, status)),
    deleteStockRequest: id => after(removeStockRequest(createClient(), id)),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const total = (rows: Row[], key: string) => rows.reduce((sum, row) => sum + Number(row[key] || 0), 0);
