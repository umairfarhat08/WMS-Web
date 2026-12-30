"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";
import { useStore } from "@/lib/store";
import { useI18n } from "@/lib/i18n";
import type { Role } from "@/lib/data";

const roleIds: Role[] = ["super_admin", "admin", "sale_manager", "factory_manager", "employee"];

export default function Users() {
  const { users, loading, addUser, toggleUser, deleteUser } = useStore();
  const { t, roleLabel, errorText } = useI18n();
  const [adding, setAdding] = useState(false);
  if (loading) return <p className="text-sm text-slate-500">{t("loading")}</p>;
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t("allowedUsers")}</h1>
        <button className="btn" onClick={() => setAdding(true)}>{t("addEmail")}</button>
      </div>
      <DataTable rows={users}
        columns={[{ key: "email", label: t("email") }, { key: "role", label: t("role"), format: v => roleLabel(v as Role) }, { key: "active", label: t("active"), format: v => v ? t("yes") : t("no") }]}
        actions={u => (
          <div className="flex gap-3">
            <button className="text-blue-700" onClick={async () => { const error = await toggleUser(u.id, !u.active); if (error) alert(errorText(error)); }}>{u.active ? t("deactivate") : t("activate")}</button>
            <button className="text-red-600" onClick={async () => { if (!confirm(t("removeEmail", { email: u.email }))) return; const error = await deleteUser(u.id); if (error) alert(errorText(error)); }}>{t("remove")}</button>
          </div>)} />
      {adding && <Modal title={t("addEmail")} initial={{}} onClose={() => setAdding(false)}
        fields={[{ key: "email", label: t("googleEmail"), type: "email" }, { key: "role", label: t("role"), type: "select", options: roleIds.map(value => ({ value, label: roleLabel(value) })) }]}
        validate={v => !/^\S+@\S+\.\S+$/.test(v.email) ? t("validEmail") : users.some(u => u.email.toLowerCase() === v.email.toLowerCase()) ? t("emailListed") : null}
        onSave={async v => { const error = await addUser(v); if (!error) setAdding(false); return error; }} />}
    </>
  );
}
