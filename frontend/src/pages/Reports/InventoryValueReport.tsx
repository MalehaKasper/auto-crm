import { useNavigate } from "react-router-dom";
import { useInventoryValueReport } from "../../api/reports";

export function InventoryValueReport() {
  const navigate = useNavigate();
  const { data, isLoading } = useInventoryValueReport();

  return (
    <div>
      <button onClick={() => navigate("/reports")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Звіти</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Вартість складу</h1>
      <p className="text-sm text-slate-400 mb-6">Поточні залишки × собівартість. Не фільтрується за датою.</p>

      {isLoading ? <div className="text-slate-400 text-sm">Завантаження...</div> : (
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-4 py-2 grid grid-cols-5 text-xs font-semibold text-slate-400 uppercase border-b border-slate-100">
            <span className="col-span-2">Запчастина</span>
            <span>Склад</span>
            <span className="text-right">Кількість</span>
            <span className="text-right">Вартість</span>
          </div>
          {data?.rows.map((r, i) => (
            <div key={i} className="px-4 py-3 grid grid-cols-5 text-sm border-b border-slate-50 last:border-0">
              <span className="col-span-2 text-slate-800">{r.part_name}</span>
              <span className="text-slate-500">{r.warehouse_name}</span>
              <span className="text-right text-slate-700">{Number(r.quantity).toLocaleString("uk-UA")}</span>
              <span className="text-right font-medium text-slate-900">{Number(r.total_value).toLocaleString("uk-UA")} грн</span>
            </div>
          ))}
          {!data?.rows.length && <div className="py-8 text-center text-slate-400 text-sm">Залишків не знайдено</div>}
          {data && data.rows.length > 0 && (
            <div className="px-4 py-3 border-t border-slate-200 flex justify-between text-sm font-semibold">
              <span className="text-slate-700">Загалом</span>
              <span className="text-slate-900">{Number(data.grand_total).toLocaleString("uk-UA")} грн</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
