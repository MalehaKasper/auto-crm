import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { DateRangePicker } from "../../components/DateRangePicker";
import { usePopularServicesReport } from "../../api/reports";

function defaultRange() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth(), 1);
  const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function PopularServicesReport() {
  const navigate = useNavigate();
  const { from: initFrom, to: initTo } = defaultRange();
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  const { data, isLoading } = usePopularServicesReport({ date_from: dateFrom, date_to: dateTo });

  const chartData = data?.rows.slice(0, 10).map((r) => ({
    name: r.service_name.length > 20 ? r.service_name.slice(0, 20) + "…" : r.service_name,
    "Кількість": r.count,
  })) ?? [];

  return (
    <div>
      <button onClick={() => navigate("/reports")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Звіти</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Популярні послуги</h1>

      <div className="mb-6">
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
      </div>

      {isLoading ? <div className="text-slate-400 text-sm">Завантаження...</div> : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-4">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={130} />
                <Tooltip />
                <Bar dataKey="Кількість" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {data?.rows.map((r, i) => (
              <div key={r.service_name} className="flex items-center justify-between px-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 w-5 text-right">{i + 1}</span>
                  <span className="text-slate-800">{r.service_name}</span>
                </div>
                <span className="font-medium text-slate-900">{r.count}</span>
              </div>
            ))}
            {!data?.rows.length && <div className="py-8 text-center text-slate-400 text-sm">Даних не знайдено</div>}
          </div>
        </>
      )}
    </div>
  );
}
