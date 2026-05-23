import { useParams, Link, useNavigate } from "react-router-dom";
import { usePurchaseOrder, useReceivePurchaseOrder, usePayPurchaseOrder, useDeletePurchaseOrder } from "../../api/purchase_orders";
import { useCounterparties } from "../../api/counterparties";
import { useParts } from "../../api/parts";
import { useWarehouses } from "../../api/warehouses";

export function PurchaseOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const { data: order } = usePurchaseOrder(orderId);
  const { data: counterparties = [] } = useCounterparties();
  const { data: parts = [] } = useParts();
  const { data: warehouses = [] } = useWarehouses();
  const receive = useReceivePurchaseOrder();
  const pay = usePayPurchaseOrder();
  const del = useDeletePurchaseOrder();
  const navigate = useNavigate();

  if (!order) return <p className="text-slate-400">Завантаження...</p>;

  const cp = counterparties.find((c) => c.id === order.counterparty_id);
  const total = order.items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_cost), 0);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link to="/purchase-orders" className="text-slate-400 hover:text-slate-600 text-sm">← Закупівлі</Link>
        <span className="text-slate-300">/</span>
        <h1 className="text-2xl font-bold text-slate-800">Замовлення #{order.id}</h1>
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${order.status === "DRAFT" ? "bg-yellow-100 text-yellow-700" : order.status === "RECEIVED" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
          {order.status}
        </span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-5 text-sm">
        <div className="flex justify-between mb-2"><span className="text-slate-500">Контрагент</span><span className="font-medium">{cp?.name ?? order.counterparty_id}</span></div>
        <div className="flex justify-between mb-2"><span className="text-slate-500">Сума</span><span className="font-semibold text-lg">{total.toFixed(2)} грн</span></div>
        {order.notes && <p className="text-slate-500 mt-2">{order.notes}</p>}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-5">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Запчастина</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Склад</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Кількість</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Ціна/од.</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Сума</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item) => {
              const part = parts.find((p) => p.id === item.part_id);
              const wh = warehouses.find((w) => w.id === item.warehouse_id);
              return (
                <tr key={item.id}>
                  <td className="px-4 py-3">{part?.name ?? item.part_id}</td>
                  <td className="px-4 py-3 text-slate-500">{wh?.name ?? item.warehouse_id}</td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right">{Number(item.unit_cost).toFixed(2)}</td>
                  <td className="px-4 py-3 text-right font-medium">{(Number(item.quantity) * Number(item.unit_cost)).toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex gap-3">
        {order.status === "DRAFT" && (
          <>
            <Link to={`/purchase-orders/${order.id}/edit`} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Редагувати</Link>
            <button onClick={() => { if (confirm("Отримати товар?")) receive.mutate(orderId); }}
              className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
              Відмітити як Отримано
            </button>
            <button onClick={() => { if (confirm("Видалити?")) del.mutate(orderId, { onSuccess: () => navigate("/purchase-orders") }); }}
              className="px-4 py-2 bg-red-100 text-red-600 rounded-lg text-sm font-medium hover:bg-red-200">
              Видалити
            </button>
          </>
        )}
        {order.status === "RECEIVED" && (
          <button onClick={() => { if (confirm("Відмітити як оплачено?")) pay.mutate(orderId); }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            Відмітити як Оплачено
          </button>
        )}
      </div>
    </div>
  );
}
