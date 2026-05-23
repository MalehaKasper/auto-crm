import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreateAdjustment, useCreateManualWriteOff } from "../../api/inventory";
import { useParts } from "../../api/parts";
import { useWarehouses } from "../../api/warehouses";

export function AdjustmentForm() {
  const navigate = useNavigate();
  const { data: parts = [] } = useParts();
  const { data: warehouses = [] } = useWarehouses();
  const createAdj = useCreateAdjustment();
  const createWriteOff = useCreateManualWriteOff();

  const [mode, setMode] = useState<"adjustment" | "writeoff">("adjustment");
  const [form, setForm] = useState({ part_id: "", warehouse_id: "", quantity_delta: "", notes: "", type: "WRITE_OFF_DEFECT" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === "adjustment") {
      await createAdj.mutateAsync({
        part_id: Number(form.part_id),
        warehouse_id: Number(form.warehouse_id),
        quantity_delta: Number(form.quantity_delta),
        notes: form.notes,
      });
    } else {
      await createWriteOff.mutateAsync({
        part_id: Number(form.part_id),
        warehouse_id: Number(form.warehouse_id),
        quantity: Math.abs(Number(form.quantity_delta)),
        type: form.type,
        notes: form.notes || undefined,
      });
    }
    navigate("/inventory");
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Коригування / Списання</h1>
      <div className="flex gap-4 mb-6">
        {(["adjustment", "writeoff"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border ${mode === m ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
          >
            {m === "adjustment" ? "Коригування" : "Ручне списання"}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 max-w-md">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Запчастина</label>
          <select value={form.part_id} onChange={(e) => setForm((f) => ({ ...f, part_id: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Обери...</option>
            {parts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Склад</label>
          <select value={form.warehouse_id} onChange={(e) => setForm((f) => ({ ...f, warehouse_id: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Обери...</option>
            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>
        {mode === "writeoff" && (
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Тип списання</label>
            <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="WRITE_OFF_DEFECT">Брак</option>
              <option value="WRITE_OFF_CONSUMPTION">Розхід</option>
            </select>
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">{mode === "adjustment" ? "Δ Кількість (+ або -)" : "Кількість"}</label>
          <input type="number" step="0.001" value={form.quantity_delta} onChange={(e) => setForm((f) => ({ ...f, quantity_delta: e.target.value }))} required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Примітка {mode === "adjustment" && <span className="text-red-500">*</span>}</label>
          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} required={mode === "adjustment"}
            rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="flex gap-3 pt-2">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Зберегти</button>
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Скасувати</button>
        </div>
      </form>
    </div>
  );
}
