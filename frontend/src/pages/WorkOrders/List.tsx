import { useState } from "react";
import { Link } from "react-router-dom";
import { useWorkOrders } from "../../api/work_orders";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Чернетка",
  IN_PROGRESS: "В роботі",
  READY_FOR_PAYMENT: "До оплати",
  CLOSED: "Закрито",
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  READY_FOR_PAYMENT: "bg-yellow-100 text-yellow-700",
  CLOSED: "bg-green-100 text-green-700",
};

export function WorkOrderList() {
  useBreadcrumb([{ label: "Наряди" }]);
  const [filterStatus, setFilterStatus] = useState<string>("");
  const { data: orders, isLoading } = useWorkOrders(filterStatus || undefined);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Наряди-замовлення</h1>
        <Link to="/work-orders/new" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
          + Новий наряд
        </Link>
      </div>

      <div className="flex gap-2 mb-4">
        {["", "DRAFT", "IN_PROGRESS", "READY_FOR_PAYMENT", "CLOSED"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterStatus === s ? "bg-blue-700 text-white" : "bg-white border border-slate-300 text-slate-600 hover:border-blue-500"
            }`}
          >
            {s ? STATUS_LABELS[s] : "Всі"}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {!orders?.length ? (
            <div className="py-12 text-center text-slate-400">Нарядів не знайдено</div>
          ) : (
            orders.map((wo) => (
              <Link key={wo.id} to={`/work-orders/${wo.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-slate-900">
                    #{wo.id} — {wo.vehicle_make} {wo.vehicle_model}
                    {wo.vehicle_plate && <span className="text-slate-400 ml-2 text-sm">({wo.vehicle_plate})</span>}
                  </div>
                  <div className="text-sm text-slate-500 mt-0.5">
                    {wo.client_name_override ?? `Клієнт #${wo.client_id}`} · {new Date(wo.created_at).toLocaleDateString("uk-UA")}
                  </div>
                </div>
                <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLORS[wo.status]}`}>
                  {STATUS_LABELS[wo.status]}
                </span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
