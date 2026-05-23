import { useState } from "react";
import { useRoles, useCreateRole, useUpdateRolePermissions, useDeleteRole } from "../../api/settings";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

const PERMISSION_GROUPS = [
  {
    label: "Наряди",
    perms: ["workorders:read", "workorders:create", "workorders:write"],
  },
  {
    label: "Рахунки",
    perms: ["invoices:read", "invoices:write"],
  },
  {
    label: "Каса",
    perms: ["cash:open_session", "cash:close_session", "cash:manage_transactions"],
  },
  {
    label: "Клієнти",
    perms: ["clients:read", "clients:write"],
  },
  {
    label: "Склад",
    perms: ["inventory:read", "inventory:write"],
  },
  {
    label: "Закупівлі",
    perms: ["purchasing:read", "purchasing:write"],
  },
  {
    label: "Табель",
    perms: ["timesheet:read", "timesheet:write", "timesheet:approve"],
  },
  {
    label: "Витрати",
    perms: ["expenses:read", "expenses:write"],
  },
  {
    label: "Бюджет",
    perms: ["budget:read", "budget:write"],
  },
  {
    label: "Каталог авто",
    perms: ["catalog:listings:read", "catalog:listings:write", "catalog:inquiries:read", "catalog:inquiries:manage"],
  },
  {
    label: "Звіти",
    perms: ["reports:financial", "reports:operations"],
  },
  {
    label: "Нотатки клієнтів",
    perms: ["notes:read", "notes:write", "notes:manage"],
  },
  {
    label: "Налаштування",
    perms: ["settings:write"],
  },
];


export function RolesSettings() {
  useBreadcrumb([{ label: "Налаштування" }, { label: "Ролі" }]);
  const { data: roles, isLoading } = useRoles();
  const createRole = useCreateRole();
  const deleteRole = useDeleteRole();
  const [newRoleName, setNewRoleName] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const updatePerms = useUpdateRolePermissions(editId ?? 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createRole.mutateAsync({ name: newRoleName, permissions: [] });
    setNewRoleName("");
  };

  const togglePerm = (p: string) =>
    setEditPerms((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);

  const handleSavePerms = async () => {
    if (!editId) return;
    await updatePerms.mutateAsync(editPerms);
    setEditId(null);
  };

  if (isLoading) return <div className="animate-pulse h-48 bg-slate-100 rounded-xl" />;

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Ролі та права</h1>

      <form onSubmit={handleCreate} className="flex gap-3 mb-6">
        <input type="text" placeholder="Назва нової ролі" value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} required
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
        <button type="submit" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">+ Роль</button>
      </form>

      <div className="space-y-4">
        {roles?.map((role) => (
          <div key={role.id} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900">{role.name}</h3>
              <div className="flex gap-2">
                <button onClick={() => { setEditId(role.id); setEditPerms(role.permissions); }}
                  className="text-sm text-blue-600 hover:underline">Редагувати права</button>
                <button onClick={() => deleteRole.mutate(role.id)} className="text-sm text-red-400 hover:text-red-600">Видалити</button>
              </div>
            </div>
            {editId === role.id ? (
              <div className="space-y-2">
                <div className="space-y-3">
                  {PERMISSION_GROUPS.map((group) => (
                    <div key={group.label}>
                      <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">{group.label}</div>
                      <div className="grid grid-cols-2 gap-1">
                        {group.perms.map((p) => (
                          <label key={p} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                            <input type="checkbox" checked={editPerms.includes(p)} onChange={() => togglePerm(p)} className="rounded" />
                            {p}
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pt-2">
                  <button onClick={handleSavePerms} className="bg-blue-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-800">Зберегти</button>
                  <button onClick={() => setEditId(null)} className="text-sm text-slate-500 hover:text-slate-800">Скасувати</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.length === 0 ? (
                  <span className="text-xs text-slate-400">Немає прав</span>
                ) : (
                  role.permissions.map((p) => (
                    <span key={p} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{p}</span>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
