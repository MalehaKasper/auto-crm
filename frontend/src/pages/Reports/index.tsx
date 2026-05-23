import { Link } from "react-router-dom";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

const REPORT_CARDS = [
  { to: "/reports/revenue", label: "Доходи", desc: "Оплати по місяцях з кумулятивом", perm: "financial" },
  { to: "/reports/pl", label: "P&L", desc: "Доходи vs витрати по місяцях", perm: "financial" },
  { to: "/reports/expenses-by-category", label: "Витрати", desc: "Розподіл витрат по категоріях", perm: "financial" },
  { to: "/reports/mechanics", label: "Механіки", desc: "Навантаження по годинах та нарядах", perm: "operations" },
  { to: "/reports/popular-services", label: "Послуги", desc: "Топ-20 популярних послуг", perm: "operations" },
  { to: "/reports/inventory-value", label: "Склад", desc: "Вартість залишків запчастин", perm: "operations" },
];

export function ReportsIndex() {
  useBreadcrumb([{ label: "Звіти" }]);
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Звіти</h1>
      <div className="grid grid-cols-2 gap-4 max-w-2xl">
        {REPORT_CARDS.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            className="bg-white rounded-xl border border-slate-200 p-5 hover:border-blue-300 hover:shadow-sm transition-all"
          >
            <div className="font-semibold text-slate-900 mb-1">{card.label}</div>
            <div className="text-sm text-slate-500">{card.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
