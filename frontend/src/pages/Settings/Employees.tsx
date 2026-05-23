import { useState } from "react";
import { useEmployees, useCreateEmployee, useUpdateEmployee } from "../../api/settings";
import type { Employee } from "../../api/settings";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export function EmployeesSettings() {
  useBreadcrumb([{ label: "Налаштування" }, { label: "Працівники" }]);
  const [includeInactive, setIncludeInactive] = useState(false);
  const { data: employees, isLoading } = useEmployees(includeInactive);
  const createEmployee = useCreateEmployee();
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", position: "", rate_type: "HOURLY", rate_amount: "0", phone: "" });
  const [deactivating, setDeactivating] = useState<number | null>(null);
  const updateEmployee = useUpdateEmployee(deactivating ?? 0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createEmployee.mutateAsync({ ...form, rate_amount: form.rate_amount as unknown as string });
    setShowCreate(false);
    setForm({ name: "", position: "", rate_type: "HOURLY", rate_amount: "0", phone: "" });
  };

  const handleDeactivate = async (emp: Employee) => {
    setDeactivating(emp.id);
    await updateEmployee.mutateAsync({ is_active: false });
    setDeactivating(null);
  };

  if (isLoading) return <div className="animate-pulse h-48 bg-slate-100 rounded-xl" />;

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Працівники</h1>
        <div className="flex gap-2">
          <label className="flex items-center gap-1.5 text-sm text-slate-600 cursor-pointer">
            <input type="checkbox" checked={includeInactive} onChange={(e) => setIncludeInactive(e.target.checked)} />
            Показати неактивних
          </label>
          <button onClick={() => setShowCreate(true)} className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
            + Додати
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-5 mb-5 space-y-3">
          <h3 className="font-medium text-slate-700">Новий працівник</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Ім'я *</label>
              <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Посада</label>
              <input type="text" value={form.position} onChange={(e) => setForm((p) => ({ ...p, position: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Тип ставки</label>
              <select value={form.rate_type} onChange={(e) => setForm((p) => ({ ...p, rate_type: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="HOURLY">Погодинно</option>
                <option value="FIXED">Фіксована</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Ставка (грн)</label>
              <input type="number" value={form.rate_amount} min={0} step={0.01}
                onChange={(e) => setForm((p) => ({ ...p, rate_amount: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Телефон</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">Зберегти</button>
            <button type="button" onClick={() => setShowCreate(false)} className="text-sm text-slate-500 hover:text-slate-800">Скасувати</button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {!employees?.length ? (
          <div className="py-12 text-center text-slate-400">Працівників не знайдено</div>
        ) : (
          employees.map((emp) => (
            <div key={emp.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <div className="font-medium text-slate-900">{emp.name} {!emp.is_active && <span className="text-xs text-red-400 ml-1">(неактивний)</span>}</div>
                <div className="text-sm text-slate-500">{emp.position} · {emp.rate_type === "HOURLY" ? `${Number(emp.rate_amount).toLocaleString("uk-UA")} грн/год` : `${Number(emp.rate_amount).toLocaleString("uk-UA")} грн`}</div>
              </div>
              {emp.is_active && (
                <button onClick={() => handleDeactivate(emp)} className="text-xs text-red-400 hover:text-red-600">Деактивувати</button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
