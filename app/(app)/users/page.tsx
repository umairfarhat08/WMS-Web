"use client";
import { useState } from "react";
import DataTable from "@/components/DataTable";
import Modal from "@/components/Modal";
import { useStore } from "@/lib/store";
import { roles } from "@/lib/permissions";
import type { Role } from "@/lib/data";

export default function Users() {
  const { users, loading, addUser, toggleUser, deleteUser } = useStore();
  const [adding, setAdding] = useState(false);
  if (loading) return <p className="text-sm text-slate-500">Loading…</p>;
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Allowed Users</h1>
        <button className="btn" onClick={() => setAdding(true)}>Add email</button>
      </div>
      <DataTable rows={users}
        columns={[{ key: "email", label: "Email" }, { key: "role", label: "Role", format: v => roles[v as Role] }, { key: "active", label: "Active", format: v => v ? "Yes" : "No" }]}
        actions={u => (
          <div className="flex gap-3">
            <button className="text-blue-700" onClick={async () => { const error = await toggleUser(u.id, !u.active); if (error) alert(error); }}>{u.active ? "Deactivate" : "Activate"}</button>
            <button className="text-red-600" onClick={async () => { if (!confirm(`Remove ${u.email}?`)) return; const error = await deleteUser(u.id); if (error) alert(error); }}>Remove</button>
          </div>)} />
      {adding && <Modal title="Add email" initial={{}} onClose={() => setAdding(false)}
        fields={[{ key: "email", label: "Google email", type: "email" }, { key: "role", label: "Role", type: "select", options: Object.entries(roles).map(([value, label]) => ({ value, label })) }]}
        validate={v => !/^\S+@\S+\.\S+$/.test(v.email) ? "Enter a valid email." : users.some(u => u.email.toLowerCase() === v.email.toLowerCase()) ? "That email is already listed." : null}
        onSave={async v => { const error = await addUser(v); if (!error) setAdding(false); return error; }} />}
    </>
  );
}
