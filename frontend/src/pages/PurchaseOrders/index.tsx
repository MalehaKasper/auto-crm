import { useState } from "react";
import { Link } from "react-router-dom";
import { usePurchaseOrders } from "../../api/purchase_orders";
import { useCounterparties } from "../../api/counterparties";

const STATUS_LABELS: Record<string, string> = { DRAFT: "Чернетка", RECEIVED: "Отримано", PAID: "Оплачено" };
const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-yellow-100 text-yellow-700",
  RECEIVED: "bg-green-100 text-green-700",
  PAID: "bg-blue-100 text-blue-700",
};

export function PurchaseOrderList() {
  const [status, setStatus] = useState("");
  const { data: orders = [] } = usePurchaseOrders({ status: status || undefined });
  const { data: counterparties = [] } = useCounterparties();
  const cpName = (id: number) => counterparties.find((c) => c.id === id)?.name ?? `#${id}`;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Закупівлі</h1>
        <Link to="/purchase-orders/new" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          + Нове замовлення
        </Link>
      </div>

      <div className="flex gap-3 mb-4">
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Всі статуси</option>
          <option value="DRAFT">Чернетка</option>
          <option value="RECEIVED">Отримано</option>
          <option value="PAID">Оплачено</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-slate-600">#</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Контрагент</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Статус</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Позицій</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Дата</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-500">#{o.id}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{cpName(o.counterparty_id)}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[o.status]}`}>
                    {STATUS_LABELS[o.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{o.items.length}</td>
                <td className="px-4 py-3 text-slate-500">{new Date(o.created_at).toLocaleDateString("uk")}</td>
                <td className="px-4 py-3 text-right">
                  <Link to={`/purchase-orders/${o.id}`} className="text-blue-600 hover:underline text-xs">Деталі</Link>
                </td>
              </tr>
            ))}
            {orders.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Замовлень немає</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
