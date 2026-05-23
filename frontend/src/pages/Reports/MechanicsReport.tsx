import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { DateRangePicker } from "../../components/DateRangePicker";
import { useMechanicsReport } from "../../api/reports";

function defaultRange() {
  const today = new Date();
  const from = new Date(today.getFullYear(), today.getMonth(), 1);
  const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function MechanicsReport() {
  const navigate = useNavigate();
  const { from: initFrom, to: initTo } = defaultRange();
  const [dateFrom, setDateFrom] = useState(initFrom);
  const [dateTo, setDateTo] = useState(initTo);
  const { data, isLoading } = useMechanicsReport({ date_from: dateFrom, date_to: dateTo });

  const chartData = data?.rows.map((r) => ({
    name: r.employee_name.split(" ")[0],
    "Години": Number(r.approved_hours),
    "Наряди": r.work_orders_count,
  })) ?? [];

  return (
    <div>
      <button onClick={() => navigate("/reports")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Звіти</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-4">Навантаження механіків</h1>

      <div className="mb-6">
        <DateRangePicker dateFrom={dateFrom} dateTo={dateTo} onChange={(f, t) => { setDateFrom(f); setDateTo(t); }} />
      </div>

      {isLoading ? <div className="text-slate-400 text-sm">Завантаження...</div> : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-4">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Години" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
            <div className="px-4 py-2 grid grid-cols-3 text-xs font-semibold text-slate-400 uppercase">
              <span>Механік</span><span className="text-right">Год. (табель)</span><span className="text-right">Наряди</span>
            </div>
            {data?.rows.map((r) => (
              <div key={r.employee_name} className="px-4 py-3 grid grid-cols-3 text-sm">
                <span className="text-slate-800">{r.employee_name}</span>
                <span className="text-right font-medium">{Number(r.approved_hours).toLocaleString("uk-UA")} год</span>
                <span className="text-right text-slate-500">{r.work_orders_count}</span>
              </div>
            ))}
            {!data?.rows.length && <div className="py-8 text-center text-slate-400 text-sm">Даних не знайдено</div>}
          </div>
        </>
      )}
    </div>
  );
}
