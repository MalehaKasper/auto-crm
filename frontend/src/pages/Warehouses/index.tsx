import { useState } from "react";
import { useWarehouses, useDeactivateWarehouse } from "../../api/warehouses";
import { WarehouseForm } from "./WarehouseForm";

export function WarehouseList() {
  const { data: warehouses = [], isLoading } = useWarehouses();
  const deactivate = useDeactivateWarehouse();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);

  if (isLoading) return <p className="text-slate-500">Завантаження...</p>;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Склади</h1>
        <button
          onClick={() => { setEditing(null); setShowForm(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          + Новий склад
        </button>
      </div>

      {showForm && (
        <WarehouseForm
          editId={editing}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Назва</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Опис</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Статус</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {warehouses.map((wh) => (
              <tr key={wh.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{wh.name}</td>
                <td className="px-4 py-3 text-slate-500">{wh.description || "—"}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${wh.is_active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                    {wh.is_active ? "Активний" : "Неактивний"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button
                    onClick={() => { setEditing(wh.id); setShowForm(true); }}
                    className="text-blue-600 hover:underline text-xs"
                  >
                    Редагувати
                  </button>
                  {wh.is_active && (
                    <button
                      onClick={() => { if (confirm("Деактивувати склад?")) deactivate.mutate(wh.id); }}
                      className="text-red-500 hover:underline text-xs"
                    >
                      Деактивувати
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {warehouses.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Складів немає</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
