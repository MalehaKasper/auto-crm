import { useState } from "react";
import { Link } from "react-router-dom";
import { useInventory, useLowStock } from "../../api/inventory";
import { useParts } from "../../api/parts";
import { useWarehouses } from "../../api/warehouses";
import { TransactionLog } from "./TransactionLog";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export function InventoryPage() {
  useBreadcrumb([{ label: "Залишки" }]);
  const [tab, setTab] = useState<"all" | "low" | "log">("all");
  const { data: allItems = [] } = useInventory();
  const { data: lowItems = [] } = useLowStock();
  const { data: parts = [] } = useParts();
  const { data: warehouses = [] } = useWarehouses();

  const partName = (id: number) => parts.find((p) => p.id === id)?.name ?? `#${id}`;
  const whName = (id: number) => warehouses.find((w) => w.id === id)?.name ?? `#${id}`;

  const items = tab === "low" ? lowItems : allItems;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Склад</h1>
        <Link to="/inventory/adjust" className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-800">
          Коригування
        </Link>
      </div>

      <div className="flex gap-4 mb-4 border-b border-slate-200">
        {(["all", "low", "log"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            {t === "all" ? "Всі залишки" : t === "low" ? `Мало (${lowItems.length})` : "Журнал транзакцій"}
          </button>
        ))}
      </div>

      {tab === "log" ? (
        <TransactionLog />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Запчастина</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Склад</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">На складі</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Зарезервовано</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Доступно</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className={`hover:bg-slate-50 ${tab === "low" ? "bg-red-50" : ""}`}>
                  <td className="px-4 py-3">
                    <Link to={`/parts/${item.part_id}`} className="text-blue-600 hover:underline">{partName(item.part_id)}</Link>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{whName(item.warehouse_id)}</td>
                  <td className="px-4 py-3 text-right">{item.quantity}</td>
                  <td className="px-4 py-3 text-right text-slate-400">{item.reserved_quantity}</td>
                  <td className="px-4 py-3 text-right font-semibold">{item.available_quantity}</td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Залишків немає</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
