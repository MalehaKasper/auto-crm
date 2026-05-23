import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { usePart, usePartStock, usePartAnalogs, useAddAnalog, useRemoveAnalog } from "../../api/parts";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export function PartDetail() {
  const { id } = useParams<{ id: string }>();
  const partId = Number(id);
  const { data: part } = usePart(partId);
  useBreadcrumb([{ label: "Запчастини", href: "/parts" }, { label: part?.name ?? `Запчастина #${id}` }]);
  const { data: stock = [] } = usePartStock(partId);
  const { data: analogs = [] } = usePartAnalogs(partId);
  const addAnalog = useAddAnalog();
  const removeAnalog = useRemoveAnalog();
  const [tab, setTab] = useState<"stock" | "analogs">("stock");
  const [analogInput, setAnalogInput] = useState("");

  if (!part) return <p className="text-slate-500">Завантаження...</p>;

  const totalAvailable = stock.reduce((sum, s) => sum + Number(s.available_quantity), 0);

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Link to="/parts" className="text-slate-400 hover:text-slate-600 text-sm">← Каталог</Link>
        <span className="text-slate-300">/</span>
        <h1 className="text-2xl font-bold text-slate-800">{part.name}</h1>
        {part.low_stock && <span className="px-2 py-0.5 rounded text-xs bg-red-100 text-red-600">Мало на складі</span>}
      </div>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-slate-500">Артикул</span><span className="font-mono">{part.part_number}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Одиниця</span><span>{part.unit}</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Ціна продажу</span><span className="font-semibold">{Number(part.sale_price).toFixed(2)} грн</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Собівартість</span><span>{Number(part.cost_price).toFixed(2)} грн</span></div>
          <div className="flex justify-between"><span className="text-slate-500">Мін. запас</span><span>{part.min_quantity}</span></div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-center items-center">
          <span className="text-4xl font-bold text-slate-800">{totalAvailable.toFixed(2)}</span>
          <span className="text-slate-400 text-sm mt-1">доступно всього</span>
          <Link to={`/parts/${partId}/edit`} className="mt-4 text-blue-600 hover:underline text-sm">Редагувати</Link>
        </div>
      </div>

      <div className="flex gap-4 mb-4 border-b border-slate-200">
        {(["stock", "analogs"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`pb-2 text-sm font-medium border-b-2 transition-colors ${tab === t ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-700"}`}
          >
            {t === "stock" ? "Залишки по складах" : "Аналоги"}
          </button>
        ))}
      </div>

      {tab === "stock" && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Склад</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">На складі</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Зарезервовано</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Доступно</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stock.map((s) => (
                <tr key={s.warehouse_id}>
                  <td className="px-4 py-3">{s.warehouse_name}</td>
                  <td className="px-4 py-3 text-right">{s.quantity}</td>
                  <td className="px-4 py-3 text-right text-slate-400">{s.reserved_quantity}</td>
                  <td className="px-4 py-3 text-right font-medium">{s.available_quantity}</td>
                </tr>
              ))}
              {stock.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">Немає залишків</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "analogs" && (
        <div>
          <div className="mb-4 flex gap-2">
            <input
              value={analogInput}
              onChange={(e) => setAnalogInput(e.target.value)}
              placeholder="ID аналогу..."
              className="border border-slate-200 rounded-lg px-3 py-2 text-sm w-40 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={() => {
                const aid = Number(analogInput);
                if (aid) { addAnalog.mutate({ partId, analogPartId: aid }); setAnalogInput(""); }
              }}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
            >
              Додати
            </button>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Аналог</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analogs.map((a) => {
                  const analogId = a.part_id === partId ? a.analog_part_id : a.part_id;
                  const analogName = a.part_id === partId ? a.analog_part_name : a.part_name;
                  return (
                    <tr key={a.id}>
                      <td className="px-4 py-3">
                        <Link to={`/parts/${analogId}`} className="text-blue-600 hover:underline">{analogName || `ID: ${analogId}`}</Link>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => removeAnalog.mutate({ partId, analogId: a.id })} className="text-red-500 hover:underline text-xs">Видалити</button>
                      </td>
                    </tr>
                  );
                })}
                {analogs.length === 0 && <tr><td colSpan={2} className="px-4 py-6 text-center text-slate-400">Аналогів немає</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
