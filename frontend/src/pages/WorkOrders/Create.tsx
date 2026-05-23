import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreateWorkOrder } from "../../api/work_orders";
import { useBreadcrumb } from "../../context/BreadcrumbContext";
import toast from "react-hot-toast";

export function WorkOrderCreate() {
  useBreadcrumb([{ label: "Наряди", href: "/work-orders" }, { label: "Новий наряд" }]);
  const navigate = useNavigate();
  const create = useCreateWorkOrder();
  const [form, setForm] = useState({
    client_name_override: "",
    client_phone_override: "",
    vehicle_make: "",
    vehicle_model: "",
    vehicle_year: "",
    vehicle_plate: "",
    notes: "",
  });
  const [error, setError] = useState("");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const payload: Record<string, unknown> = {
        client_name_override: form.client_name_override || undefined,
        client_phone_override: form.client_phone_override || undefined,
        vehicle_make: form.vehicle_make || undefined,
        vehicle_model: form.vehicle_model || undefined,
        vehicle_plate: form.vehicle_plate || undefined,
        notes: form.notes || undefined,
      };
      if (form.vehicle_year) payload.vehicle_year = Number(form.vehicle_year);
      const wo = await create.mutateAsync(payload);
      toast.success("Наряд створено");
      navigate(`/work-orders/${wo.id}`);
    } catch {
      toast.error("Помилка при створенні наряду");
      setError("Помилка при створенні наряду");
    }
  };

  return (
    <div className="max-w-xl">
      <button onClick={() => navigate("/work-orders")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Назад</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Новий наряд</h1>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <p className="font-medium text-slate-700">Клієнт (walk-in)</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Ім'я</label>
              <input type="text" value={form.client_name_override} onChange={set("client_name_override")}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Телефон</label>
              <input type="tel" value={form.client_phone_override} onChange={set("client_phone_override")}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <p className="font-medium text-slate-700">Автомобіль</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Марка</label>
              <input type="text" placeholder="Toyota" value={form.vehicle_make} onChange={set("vehicle_make")}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Модель</label>
              <input type="text" placeholder="Camry" value={form.vehicle_model} onChange={set("vehicle_model")}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Рік</label>
              <input type="number" placeholder="2020" value={form.vehicle_year} onChange={set("vehicle_year")} min={1900} max={2100}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Держномер</label>
              <input type="text" placeholder="AA1234BB" value={form.vehicle_plate} onChange={set("vehicle_plate")}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Нотатки</label>
          <textarea value={form.notes} onChange={set("notes")} rows={3}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 resize-none" />
        </div>

        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button type="submit" disabled={create.isPending}
          className="w-full bg-blue-700 text-white py-3 rounded-xl font-medium hover:bg-blue-800 disabled:opacity-50">
          {create.isPending ? "Створення..." : "Створити наряд"}
        </button>
      </form>
    </div>
  );
}
