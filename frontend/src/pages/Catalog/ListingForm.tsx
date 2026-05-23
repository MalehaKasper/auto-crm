import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useCreateListing, useUpdateListing, useCatalogListing } from "../../api/catalog_listings";
import toast from "react-hot-toast";

export function ListingForm() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const isEdit = !!id;
  const { data: existing } = useCatalogListing(id ?? "");
  const createListing = useCreateListing();
  const updateListing = useUpdateListing(id ?? "");

  const [form, setForm] = useState({
    type: "SALE",
    make: "",
    model: "",
    year: new Date().getFullYear(),
    year_max: "",
    mileage: "",
    mileage_max: "",
    price: "",
    bargain_enabled: true,
    description: "",
  });

  useEffect(() => {
    if (existing) {
      setForm({
        type: existing.type,
        make: existing.make,
        model: existing.model,
        year: existing.year,
        year_max: existing.year_max?.toString() ?? "",
        mileage: existing.mileage?.toString() ?? "",
        mileage_max: existing.mileage_max?.toString() ?? "",
        price: existing.price ?? "",
        bargain_enabled: existing.bargain_enabled,
        description: existing.description,
      });
    }
  }, [existing]);

  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      year: Number(form.year),
      year_max: form.year_max ? Number(form.year_max) : null,
      mileage: form.mileage ? Number(form.mileage) : null,
      mileage_max: form.mileage_max ? Number(form.mileage_max) : null,
      price: form.price || null,
    };
    try {
      if (isEdit) {
        await updateListing.mutateAsync(payload);
        toast.success("Оголошення збережено");
        navigate(`/catalog/${id}`);
      } else {
        const listing = await createListing.mutateAsync(payload);
        toast.success("Оголошення створено");
        navigate(`/catalog/${listing.id}`);
      }
    } catch {
      toast.error("Помилка. Спробуйте ще раз");
    }
  };

  const inp = "w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300";

  return (
    <div className="max-w-xl">
      <button onClick={() => navigate(isEdit ? `/catalog/${id}` : "/catalog")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Назад</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">{isEdit ? "Редагувати оголошення" : "Нове оголошення"}</h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Тип</label>
          <select value={form.type} onChange={(e) => set("type", e.target.value)} className={inp}>
            <option value="SALE">Продаж</option>
            <option value="WANTED">Викуп</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Марка</label>
            <input value={form.make} onChange={(e) => set("make", e.target.value)} required className={inp} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Модель</label>
            <input value={form.model} onChange={(e) => set("model", e.target.value)} required className={inp} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Рік (від)</label>
            <input type="number" value={form.year} onChange={(e) => set("year", e.target.value)} required className={inp} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Рік (до)</label>
            <input type="number" value={form.year_max} onChange={(e) => set("year_max", e.target.value)} className={inp} placeholder="необов'язково" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Пробіг від (км)</label>
            <input type="number" value={form.mileage} onChange={(e) => set("mileage", e.target.value)} className={inp} placeholder="необов'язково" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Пробіг до (км)</label>
            <input type="number" value={form.mileage_max} onChange={(e) => set("mileage_max", e.target.value)} className={inp} placeholder="необов'язково" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ціна (грн)</label>
            <input value={form.price} onChange={(e) => set("price", e.target.value)} className={inp} placeholder="необов'язково" />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.bargain_enabled} onChange={(e) => set("bargain_enabled", e.target.checked)} />
              Торг доречний
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Опис</label>
          <textarea value={form.description} onChange={(e) => set("description", e.target.value)} required rows={5} className={inp} />
        </div>

        <button
          type="submit"
          disabled={createListing.isPending || updateListing.isPending}
          className="w-full py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {isEdit ? "Зберегти зміни" : "Створити оголошення"}
        </button>
      </form>
    </div>
  );
}
