import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { usePart, useCreatePart, useUpdatePart } from "../../api/parts";

export function PartForm() {
  const { id } = useParams<{ id?: string }>();
  const isEdit = !!id;
  const { data: existing } = usePart(Number(id));
  const create = useCreatePart();
  const update = useUpdatePart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    part_number: "", name: "", unit: "шт", sale_price: "0", cost_price: "0", min_quantity: "0",
  });

  useEffect(() => {
    if (existing) {
      setForm({
        part_number: existing.part_number,
        name: existing.name,
        unit: existing.unit,
        sale_price: existing.sale_price,
        cost_price: existing.cost_price,
        min_quantity: existing.min_quantity,
      });
    }
  }, [existing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) {
      await update.mutateAsync({ id: Number(id), ...form });
      navigate(`/parts/${id}`);
    } else {
      const p = await create.mutateAsync(form);
      navigate(`/parts/${p.id}`);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">{isEdit ? "Редагувати запчастину" : "Нова запчастина"}</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 max-w-lg">
        {(["part_number", "name", "unit"] as const).map((field) => (
          <div key={field}>
            <label className="block text-sm font-medium text-slate-600 mb-1 capitalize">{field === "part_number" ? "Артикул" : field === "name" ? "Назва" : "Одиниця"}</label>
            <input
              value={form[field]}
              onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
              required={field !== "unit"}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        ))}
        {(["sale_price", "cost_price", "min_quantity"] as const).map((field) => (
          <div key={field}>
            <label className="block text-sm font-medium text-slate-600 mb-1">
              {field === "sale_price" ? "Ціна продажу" : field === "cost_price" ? "Собівартість" : "Мін. залишок"}
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={form[field]}
              onChange={(e) => setForm((f) => ({ ...f, [field]: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        ))}
        <div className="flex gap-3 pt-2">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            Зберегти
          </button>
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            Скасувати
          </button>
        </div>
      </form>
    </div>
  );
}
