import { useState, useEffect } from "react";
import { useCompanySettings, useUpdateSettings } from "../../api/settings";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export function CompanySettings() {
  useBreadcrumb([{ label: "Налаштування" }, { label: "Компанія" }]);
  const { data: settings, isLoading } = useCompanySettings();
  const update = useUpdateSettings();
  const [form, setForm] = useState({ company_name: "", currency: "UAH", vat_rate: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm({ company_name: settings.company_name, currency: settings.currency, vat_rate: settings.vat_rate ? String(Number(settings.vat_rate) * 100) : "" });
    }
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await update.mutateAsync({
      company_name: form.company_name,
      currency: form.currency,
      vat_rate: form.vat_rate ? (Number(form.vat_rate) / 100) as unknown as string : undefined,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (isLoading) return <div className="animate-pulse h-48 bg-slate-100 rounded-xl" />;

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Налаштування компанії</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Назва компанії</label>
          <input type="text" value={form.company_name} onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Валюта (ISO 4217)</label>
          <input type="text" value={form.currency} maxLength={3} onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value.toUpperCase() }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">ПДВ (%)</label>
          <input type="number" placeholder="0 — без ПДВ" value={form.vat_rate} min={0} max={100} step={0.01}
            onChange={(e) => setForm((p) => ({ ...p, vat_rate: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          <p className="text-xs text-slate-400 mt-1">Залиш порожнім щоб вимкнути ПДВ</p>
        </div>
        <button type="submit" disabled={update.isPending}
          className="w-full bg-blue-700 text-white py-2.5 rounded-lg font-medium hover:bg-blue-800 disabled:opacity-50">
          {update.isPending ? "Збереження..." : saved ? "Збережено ✓" : "Зберегти"}
        </button>
      </form>
    </div>
  );
}
