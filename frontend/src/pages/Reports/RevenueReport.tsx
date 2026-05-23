import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { DateRangePicker } from "../../components/DateRangePicker";
import { useRevenueReport } from "../../api/reports";

function defaultRange() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth() - 5, 1);
  const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function RevenueReport() {
  const navigate = useNavigate();
  const { from: initFrom, to: initTo } = defaultRange();
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  const [groupBy, setGroupBy] = useState<"month" | "week">("month");
  const { data, isLoading } = useRevenueReport({ date_from: dateFrom, date_to: dateTo, group_by: groupBy });

  const chartData = data?.periods.map((p) => ({
    period: p.period_label,
    "Дохід": Number(p.total_paid),
    "Кумулятив": Number(p.cumulative),
  })) ?? [];

  return (
    <div>
      <button onClick={() => navigate("/reports")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Звіти</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Доходи</h1>

      <div className="flex items-center gap-4 mb-6 flex-wrap">
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
        <div className="flex gap-1">
          {(["month", "week"] as const).map((g) => (
            <button key={g} onClick={() => setGroupBy(g)}
              className={`px-3 py-1.5 text-xs rounded-lg border ${groupBy === g ? "bg-blue-600 text-white border-blue-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              {g === "month" ? "Місяць" : "Тиждень"}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? <div className="text-slate-400 text-sm">Завантаження...</div> : (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <ResponsiveContainer width="100%" height={320}>
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="period" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => `${v.toLocaleString("uk-UA")} грн`} />
              <Legend />
              <Bar dataKey="Дохід" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="Кумулятив" stroke="#10b981" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
