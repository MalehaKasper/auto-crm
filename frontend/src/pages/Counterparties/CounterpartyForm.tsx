import { useState, useEffect } from "react";
import { useCounterparties, useCreateCounterparty, useUpdateCounterparty } from "../../api/counterparties";

interface Props { editId: number | null; onClose: () => void; }

export function CounterpartyForm({ editId, onClose }: Props) {
  const { data: list = [] } = useCounterparties();
  const create = useCreateCounterparty();
  const update = useUpdateCounterparty();
  const existing = list.find((c) => c.id === editId);

  const blank = { name: "", type: "SUPPLIER", edrpou: "", iban: "", bank_name: "", mfo: "", contact_person: "", phone: "", email: "" };
  const [form, setForm] = useState(blank);

  useEffect(() => {
    if (existing) {
      setForm({ name: existing.name, type: existing.type, edrpou: existing.edrpou ?? "", iban: existing.iban ?? "", bank_name: existing.bank_name ?? "", mfo: existing.mfo ?? "", contact_person: existing.contact_person ?? "", phone: existing.phone ?? "", email: existing.email ?? "" });
    } else {
      setForm(blank);
    }
  }, [editId]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v || null]));
    if (editId) await update.mutateAsync({ id: editId, ...payload });
    else await create.mutateAsync(payload as any);
    onClose();
  };

  const fields: { key: keyof typeof form; label: string }[] = [
    { key: "name", label: "Назва" }, { key: "edrpou", label: "ЄДРПОУ" }, { key: "iban", label: "IBAN" },
    { key: "bank_name", label: "Банк" }, { key: "mfo", label: "МФО" }, { key: "contact_person", label: "Контактна особа" },
    { key: "phone", label: "Телефон" }, { key: "email", label: "Email" },
  ];

  return (
    <div className="mb-6 bg-white border border-slate-200 rounded-xl p-5">
      <h2 className="text-lg font-semibold text-slate-700 mb-4">{editId ? "Редагувати" : "Новий контрагент"}</h2>
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-slate-600 mb-1">Тип</label>
          <select value={form.type} onChange={set("type")} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
            <option value="SUPPLIER">Постачальник</option>
            <option value="OTHER">Інший</option>
          </select>
        </div>
        {fields.map(({ key, label }) => (
          <div key={key}>
            <label className="block text-sm font-medium text-slate-600 mb-1">{label}{key === "name" && <span className="text-red-500 ml-1">*</span>}</label>
            <input value={form[key]} onChange={set(key)} required={key === "name"}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        ))}
        <div className="col-span-2 flex gap-3 pt-2">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Зберегти</button>
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Скасувати</button>
        </div>
      </form>
    </div>
  );
}
