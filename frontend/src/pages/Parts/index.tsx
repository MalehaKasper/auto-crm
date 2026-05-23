import { useState } from "react";
import { Link } from "react-router-dom";
import { useParts } from "../../api/parts";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export function PartList() {
  useBreadcrumb([{ label: "Запчастини" }]);
  const [search, setSearch] = useState("");
  const { data: parts = [], isLoading } = useParts(search || undefined);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Каталог запчастин</h1>
        <Link to="/parts/new" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          + Нова запчастина
        </Link>
      </div>

      <div className="mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Пошук за назвою або артикулом..."
          className="w-full max-w-md border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {isLoading ? (
        <p className="text-slate-500">Завантаження...</p>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Артикул</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Назва</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Од.</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Ціна продажу</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Собівартість</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {parts.map((part) => (
                <tr key={part.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-500 font-mono text-xs">{part.part_number}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">
                    {part.name}
                    {part.low_stock && (
                      <span className="ml-2 px-1.5 py-0.5 rounded text-xs bg-red-100 text-red-600">↓ Мало</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{part.unit}</td>
                  <td className="px-4 py-3 text-right text-slate-700">{Number(part.sale_price).toFixed(2)} грн</td>
                  <td className="px-4 py-3 text-right text-slate-500">{Number(part.cost_price).toFixed(2)} грн</td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/parts/${part.id}`} className="text-blue-600 hover:underline text-xs">Деталі</Link>
                  </td>
                </tr>
              ))}
              {parts.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Запчастини не знайдено</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
