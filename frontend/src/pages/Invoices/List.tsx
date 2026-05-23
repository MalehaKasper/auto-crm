import { useState } from "react";
import { Link } from "react-router-dom";
import { useInvoices } from "../../api/invoices";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

const STATUS_LABELS: Record<string, string> = {
  UNPAID: "Не оплачено",
  PARTIALLY_PAID: "Частково",
  PAID: "Оплачено",
  CANCELLED: "Скасовано",
};

const STATUS_COLORS: Record<string, string> = {
  UNPAID: "bg-red-100 text-red-700",
  PARTIALLY_PAID: "bg-yellow-100 text-yellow-700",
  PAID: "bg-green-100 text-green-700",
  CANCELLED: "bg-slate-100 text-slate-500",
};

export function InvoiceList() {
  useBreadcrumb([{ label: "Рахунки" }]);
  const [filterStatus, setFilterStatus] = useState("");
  const { data: invoices, isLoading } = useInvoices(filterStatus || undefined);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Рахунки</h1>
      <div className="flex gap-2 mb-4">
        {["", "UNPAID", "PARTIALLY_PAID", "PAID", "CANCELLED"].map((s) => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              filterStatus === s ? "bg-blue-700 text-white" : "bg-white border border-slate-300 text-slate-600 hover:border-blue-500"
            }`}>
            {s ? STATUS_LABELS[s] : "Всі"}
          </button>
        ))}
      </div>
      {isLoading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-slate-100 rounded-xl animate-pulse" />)}</div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {!invoices?.length ? (
            <div className="py-12 text-center text-slate-400">Рахунків не знайдено</div>
          ) : (
            invoices.map((inv) => (
              <Link key={inv.id} to={`/invoices/${inv.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-slate-900">Рахунок #{inv.id} · Наряд #{inv.work_order_id}</div>
                  <div className="text-sm text-slate-500 mt-0.5">{new Date(inv.created_at).toLocaleDateString("uk-UA")}</div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-bold text-slate-900">{Number(inv.total_amount).toLocaleString("uk-UA")} грн</span>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STATUS_COLORS[inv.status]}`}>
                    {STATUS_LABELS[inv.status]}
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
