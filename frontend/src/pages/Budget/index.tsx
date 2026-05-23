import { useState } from "react";
import { useBudgetSummary } from "../../api/budget";
import { BudgetForm } from "./BudgetForm";

export function BudgetPage() {
  const now = new Date();
  const [dateFrom, setDateFrom] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
  const [dateTo, setDateTo] = useState(now.toISOString().split("T")[0]);
  const [showForm, setShowForm] = useState(false);

  const { data: summary = [] } = useBudgetSummary(dateFrom, dateTo);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Бюджет</h1>
        <button onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          + Новий бюджет
        </button>
      </div>

      {showForm && <BudgetForm onClose={() => setShowForm(false)} />}

      <div className="flex gap-3 mb-4">
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        <span className="self-center text-slate-400">—</span>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Категорія</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Бюджет</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Витрачено</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Залишок</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {summary.map((row) => (
              <tr key={row.category_id} className={`hover:bg-slate-50 ${row.over_budget ? "bg-red-50" : ""}`}>
                <td className="px-4 py-3 font-medium text-slate-800">
                  {row.category_name}
                  {row.over_budget && <span className="ml-2 text-xs text-red-600">↑ Перевищено</span>}
                </td>
                <td className="px-4 py-3 text-right text-slate-500">{row.budgeted ? `${Number(row.budgeted).toFixed(2)} грн` : "—"}</td>
                <td className={`px-4 py-3 text-right font-medium ${row.over_budget ? "text-red-600" : "text-slate-800"}`}>
                  {Number(row.actual).toFixed(2)} грн
                </td>
                <td className={`px-4 py-3 text-right ${row.over_budget ? "text-red-600" : "text-green-600"}`}>
                  {row.remaining !== null ? `${Number(row.remaining).toFixed(2)} грн` : "—"}
                </td>
              </tr>
            ))}
            {summary.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Категорій немає</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
