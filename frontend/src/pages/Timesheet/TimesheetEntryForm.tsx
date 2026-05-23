import { useState } from "react";
import { useCreateTimesheetEntry } from "../../api/timesheet";

interface Props { onClose: () => void; }

export function TimesheetEntryForm({ onClose }: Props) {
  const create = useCreateTimesheetEntry();
  const [form, setForm] = useState({ employee_id: "", date: new Date().toISOString().split("T")[0], hours: "", work_order_id: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await create.mutateAsync({
      employee_id: Number(form.employee_id),
      date: form.date,
      hours: Number(form.hours),
      work_order_id: form.work_order_id ? Number(form.work_order_id) : undefined,
    });
    onClose();
  };

  return (
    <div className="mb-6 bg-white border border-slate-200 rounded-xl p-5">
      <h2 className="text-lg font-semibold text-slate-700 mb-4">Новий запис табелю</h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">ID Працівника</label>
          <input type="number" value={form.employee_id} onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Дата</label>
          <input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Годин</label>
          <input type="number" step="0.5" min="0" value={form.hours} onChange={(e) => setForm((f) => ({ ...f, hours: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Наряд (необов.)</label>
          <input type="number" value={form.work_order_id} onChange={(e) => setForm((f) => ({ ...f, work_order_id: e.target.value }))}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="col-span-2 flex gap-3 pt-2">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Зберегти</button>
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Скасувати</button>
        </div>
      </form>
    </div>
  );
}
