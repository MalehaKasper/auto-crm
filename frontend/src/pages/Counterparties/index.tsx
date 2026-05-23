import { useState } from "react";
import { useCounterparties, useDeactivateCounterparty } from "../../api/counterparties";
import { CounterpartyForm } from "./CounterpartyForm";

export function CounterpartyList() {
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const { data: counterparties = [] } = useCounterparties({ q: search || undefined, type: typeFilter || undefined });
  const deactivate = useDeactivateCounterparty();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Контрагенти</h1>
        <button onClick={() => { setEditId(null); setShowForm(true); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          + Новий контрагент
        </button>
      </div>

      {showForm && <CounterpartyForm editId={editId} onClose={() => { setShowForm(false); setEditId(null); }} />}

      <div className="flex gap-3 mb-4">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Пошук..."
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Всі типи</option>
          <option value="SUPPLIER">Постачальник</option>
          <option value="OTHER">Інші</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Назва</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Тип</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">ЄДРПОУ</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Телефон</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {counterparties.map((cp) => (
              <tr key={cp.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{cp.name}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${cp.type === "SUPPLIER" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>
                    {cp.type === "SUPPLIER" ? "Постачальник" : "Інший"}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{cp.edrpou || "—"}</td>
                <td className="px-4 py-3 text-slate-500">{cp.phone || "—"}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button onClick={() => { setEditId(cp.id); setShowForm(true); }} className="text-blue-600 hover:underline text-xs">Ред.</button>
                  <button onClick={() => { if (confirm("Деактивувати?")) deactivate.mutate(cp.id); }} className="text-red-500 hover:underline text-xs">Деакт.</button>
                </td>
              </tr>
            ))}
            {counterparties.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Контрагентів немає</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
