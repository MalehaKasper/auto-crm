import { useState } from "react";
import { useCreateBudget } from "../../api/budget";
import { useExpenseCategories } from "../../api/expenses";

interface Props { onClose: () => void; }

export function BudgetForm({ onClose }: Props) {
  const create = useCreateBudget();
  const { data: categories = [] } = useExpenseCategories();
  const [form, setForm] = useState({ category_id: "", amount: "", period_start: "", period_end: "", label: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await create.mutateAsync({
      category_id: Number(form.category_id),
      amount: Number(form.amount),
      period_start: form.period_start,
      period_end: form.period_end,
      label: form.label || undefined,
    });
    onClose();
  };

  return (
    <div className="mb-6 bg-white border border-slate-200 rounded-xl p-5">
      <h2 className="text-lg font-semibold text-slate-700 mb-4">Новий бюджет</h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-slate-600 mb-1">Категорія</label>
          <select value={form.category_id} onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
            <option value="">Обери...</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Сума (грн)</label>
          <input type="number" step="0.01" min="0" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Назва (необов.)</label>
          <input value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Початок</label>
          <input type="date" value={form.period_start} onChange={(e) => setForm((f) => ({ ...f, period_start: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Кінець</label>
          <input type="date" value={form.period_end} onChange={(e) => setForm((f) => ({ ...f, period_end: e.target.value }))} required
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
