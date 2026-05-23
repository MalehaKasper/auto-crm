import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { DateRangePicker } from "../../components/DateRangePicker";
import { useExpensesByCategoryReport } from "../../api/reports";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4", "#84cc16"];

function defaultRange() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth(), 1);
  const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function ExpensesByCategoryReport() {
  const navigate = useNavigate();
  const { from: initFrom, to: initTo } = defaultRange();
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  const { data, isLoading } = useExpensesByCategoryReport({ date_from: dateFrom, date_to: dateTo });

  const chartData = data?.rows.map((r) => ({
    name: r.category_name,
    value: Number(r.total_amount),
  })) ?? [];

  const total = chartData.reduce((s, r) => s + r.value, 0);

  return (
    <div>
      <button onClick={() => navigate("/reports")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Звіти</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Витрати по категоріях</h1>

      <div className="mb-6">
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
      </div>

      {isLoading ? <div className="text-slate-400 text-sm">Завантаження...</div> : (
        <div className="grid grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={chartData} cx="50%" cy="50%" innerRadius={70} outerRadius={120} dataKey="value" paddingAngle={2}>
                  {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `${v.toLocaleString("uk-UA")} грн`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            {data?.rows.map((r, i) => (
              <div key={r.category_name} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-sm text-slate-700">{r.category_name}</span>
                </div>
                <div className="text-right">
                  <div className="text-sm font-medium text-slate-900">{Number(r.total_amount).toLocaleString("uk-UA")} грн</div>
                  <div className="text-xs text-slate-400">{total ? Math.round((Number(r.total_amount) / total) * 100) : 0}%</div>
                </div>
              </div>
            ))}
            {!data?.rows.length && <div className="py-8 text-center text-slate-400 text-sm">Витрат не знайдено</div>}
          </div>
        </div>
      )}
    </div>
  );
}
