import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { DateRangePicker } from "../../components/DateRangePicker";
import { usePLReport } from "../../api/reports";

function defaultRange() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth() - 5, 1);
  const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function PLReport() {
  const navigate = useNavigate();
  const { from: initFrom, to: initTo } = defaultRange();
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  const { data, isLoading } = usePLReport({ date_from: dateFrom, date_to: dateTo });

  const chartData = data?.periods.map((p) => ({
    period: p.period_label,
    "Дохід": Number(p.revenue),
    "Витрати": Number(p.expenses),
  })) ?? [];

  const totalNet = data?.periods.reduce((s, p) => s + Number(p.net), 0) ?? 0;

  return (
    <div>
      <button onClick={() => navigate("/reports")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Звіти</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">P&L</h1>

      <div className="mb-6">
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
      </div>

      {!isLoading && (
        <div className={`inline-block px-4 py-2 rounded-lg text-sm font-medium mb-4 ${totalNet >= 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
          Чистий прибуток: {totalNet.toLocaleString("uk-UA")} грн
        </div>
      )}

      {isLoading ? <div className="text-slate-400 text-sm">Завантаження...</div> : (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => `${v.toLocaleString("uk-UA")} грн`} />
              <Legend />
              <Bar dataKey="Дохід" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Витрати" fill="#f87171" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
