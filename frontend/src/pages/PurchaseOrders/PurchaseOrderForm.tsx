import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCreatePurchaseOrder } from "../../api/purchase_orders";
import { useCounterparties } from "../../api/counterparties";
import { useParts } from "../../api/parts";
import { useWarehouses } from "../../api/warehouses";

interface LineItem { part_id: string; warehouse_id: string; quantity: string; unit_cost: string; }

export function PurchaseOrderForm() {
  const navigate = useNavigate();
  const { data: counterparties = [] } = useCounterparties({ type: "SUPPLIER" });
  const { data: parts = [] } = useParts();
  const { data: warehouses = [] } = useWarehouses();
  const create = useCreatePurchaseOrder();

  const [cpId, setCpId] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([{ part_id: "", warehouse_id: "", quantity: "1", unit_cost: "0" }]);

  const addItem = () => setItems((i) => [...i, { part_id: "", warehouse_id: "", quantity: "1", unit_cost: "0" }]);
  const removeItem = (idx: number) => setItems((i) => i.filter((_, j) => j !== idx));
  const updateItem = (idx: number, field: keyof LineItem, value: string) =>
    setItems((i) => i.map((item, j) => j === idx ? { ...item, [field]: value } : item));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const order = await create.mutateAsync({
      counterparty_id: Number(cpId),
      notes: notes || undefined,
      items: items.map((i) => ({ part_id: Number(i.part_id), warehouse_id: Number(i.warehouse_id), quantity: Number(i.quantity), unit_cost: Number(i.unit_cost) })),
    });
    navigate(`/purchase-orders/${order.id}`);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-800 mb-6">Нове замовлення на закупівлю</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Постачальник</label>
            <select value={cpId} onChange={(e) => setCpId(e.target.value)} required
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm">
              <option value="">Обери постачальника...</option>
              {counterparties.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-600 mb-1">Примітка</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-700">Позиції</h2>
            <button type="button" onClick={addItem} className="text-blue-600 text-sm hover:underline">+ Додати</button>
          </div>
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="grid grid-cols-5 gap-3 items-end">
                <select value={item.part_id} onChange={(e) => updateItem(idx, "part_id", e.target.value)} required
                  className="col-span-2 border border-slate-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">Запчастина...</option>
                  {parts.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <select value={item.warehouse_id} onChange={(e) => updateItem(idx, "warehouse_id", e.target.value)} required
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm">
                  <option value="">Склад...</option>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <input type="number" step="0.001" min="0" value={item.quantity} onChange={(e) => updateItem(idx, "quantity", e.target.value)} placeholder="К-сть" required
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                <div className="flex gap-2">
                  <input type="number" step="0.01" min="0" value={item.unit_cost} onChange={(e) => updateItem(idx, "unit_cost", e.target.value)} placeholder="Ціна" required
                    className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm" />
                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItem(idx)} className="text-red-400 hover:text-red-600 text-lg font-bold">×</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Зберегти</button>
          <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Скасувати</button>
        </div>
      </form>
    </div>
  );
}
