import { useState } from "react";
import { useCreateExpense, useExpenseCategories } from "../../api/expenses";
import { useCounterparties } from "../../api/counterparties";

interface Props { onClose: () => void; }

export function ExpenseForm({ onClose }: Props) {
  const create = useCreateExpense();
  const { data: categories = [] } = useExpenseCategories();
  const { data: counterparties = [] } = useCounterparties();
  const [budgetWarning, setBudgetWarning] = useState<string | null>(null);

  const [form, setForm] = useState({
    amount: "", date: new Date().toISOString().split("T")[0], category_id: "", description: "", counterparty_id: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await create.mutateAsync({
      amount: Number(form.amount),
      date: form.date,
      category_id: Number(form.category_id),
      description: form.description || undefined,
      counterparty_id: form.counterparty_id ? Number(form.counterparty_id) : undefined,
    });
    if (res.budget_exceeded) {
      setBudgetWarning(`Перевищено бюджет на ${Number(res.overage_amount).toFixed(2)} грн!`);
      return;
    }
    onClose();
  };

  return (
    <div className="mb-6 bg-white border border-slate-200 rounded-xl p-5">
      <h2 className="text-lg font-semibold text-slate-700 mb-4">Нова витрата</h2>
      {budgetWarning && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
          {budgetWarning}
          <button onClick={onClose} className="ml-3 underline text-xs">Закрити</button>
        </div>
      )}
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Сума (грн)</label>
          <input type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Дата</label>
          <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Категорія</label>
          <select value={form.category_id} onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
            <option value="">Обери...</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Контрагент (необов.)</label>
          <select value={form.counterparty_id} onChange={(e) => setForm((f) => ({ ...f, counterparty_id: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
            <option value="">—</option>
            {counterparties.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label className="block text-sm font-medium text-slate-600 mb-1">Опис</label>
          <input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div className="col-span-2 flex gap-3 pt-2">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Зберегти</button>
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Скасувати</button>
        </div>
      </form>
    </div>
  );
}
