import { useState } from "react";
import { useExpenses, useExpenseCategories } from "../../api/expenses";
import { ExpenseForm } from "./ExpenseForm";

export function ExpensesPage() {
  const [categoryId, setCategoryId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showForm, setShowForm] = useState(false);
  const { data: categories = [] } = useExpenseCategories();
  const { data: expenses = [] } = useExpenses({
    category_id: categoryId ? Number(categoryId) : undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
  });

  const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? `#${id}`;
  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Витрати</h1>
        <button onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          + Нова витрата
        </button>
      </div>

      {showForm && <ExpenseForm onClose={() => setShowForm(false)} />}

      <div className="flex gap-3 mb-4">
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Всі категорії</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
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
              <th className="text-left px-4 py-3 font-medium text-slate-600">Дата</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Категорія</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Опис</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Сума</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {expenses.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-500">{e.date}</td>
                <td className="px-4 py-3">{catName(e.category_id)}</td>
                <td className="px-4 py-3 text-slate-500">{e.description || "—"}</td>
                <td className="px-4 py-3 text-right font-medium">{Number(e.amount).toFixed(2)} грн</td>
              </tr>
            ))}
            {expenses.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Витрат немає</td></tr>}
          </tbody>
          {expenses.length > 0 && (
            <tfoot className="border-t border-slate-200 bg-slate-50">
              <tr>
                <td colSpan={3} className="px-4 py-3 text-sm font-medium text-slate-600">Всього</td>
                <td className="px-4 py-3 text-right font-bold text-slate-800">{total.toFixed(2)} грн</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
