import type { Role } from "./data";

export const roleList: Role[] = ["super_admin", "admin", "sale_manager", "factory_manager", "employee"];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && roleList.includes(value as Role);
}
