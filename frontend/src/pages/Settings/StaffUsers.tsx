import { useState } from "react";
import { useStaffUsers, useCreateStaffUser, useRoles } from "../../api/settings";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export function StaffUsersSettings() {
  useBreadcrumb([{ label: "Налаштування" }, { label: "Персонал CRM" }]);
  const { data: users, isLoading } = useStaffUsers();
  const { data: roles } = useRoles();
  const createUser = useCreateStaffUser();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ login: "", name: "", role_id: 0, password: "" });
  const [error, setError] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await createUser.mutateAsync(form);
      setShowCreate(false);
      setForm({ login: "", name: "", role_id: 0, password: "" });
    } catch {
      setError("Помилка створення. Перевірте дані.");
    }
  };

  if (isLoading) return <div className="animate-pulse h-48 bg-slate-100 rounded-xl" />;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Персонал CRM</h1>
        <button onClick={() => setShowCreate(true)} className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
          + Новий користувач
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 mb-5 space-y-3">
          <h3 className="font-medium text-slate-700">Новий staff user</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Логін *</label>
              <input type="text" value={form.login} onChange={(e) => setForm((p) => ({ ...p, login: e.target.value }))} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Ім'я *</label>
              <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Роль *</label>
              <select value={form.role_id} onChange={(e) => setForm((p) => ({ ...p, role_id: Number(e.target.value) }))} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500">
                <option value={0} disabled>Оберіть роль</option>
                {roles?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Тимчасовий пароль *</label>
              <input type="password" value={form.password} onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} required minLength={8}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
          </div>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">Створити</button>
            <button type="button" onClick={() => setShowCreate(false)} className="text-sm text-slate-500 hover:text-slate-800">Скасувати</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {!users?.length ? (
          <div className="py-12 text-center text-slate-400">Немає користувачів</div>
        ) : (
          users.map((u) => {
            const role = roles?.find((r) => r.id === u.role_id);
            return (
              <div key={u.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <div className="font-medium text-slate-900">{u.name}</div>
                  <div className="text-sm text-slate-500">{u.login} · {role?.name ?? `Role #${u.role_id}`}</div>
                </div>
                <div className="flex items-center gap-2">
                  {!u.is_active && <span className="text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full">Неактивний</span>}
                  {u.must_change_password && <span className="text-xs text-yellow-600 bg-yellow-50 px-2 py-0.5 rounded-full">Змінити пароль</span>}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
