import { useState } from "react";
import { useTimesheetEntries } from "../../api/timesheet";
import { TimesheetEntryForm } from "./TimesheetEntryForm";
import { ApprovalModal } from "./ApprovalModal";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

export function TimesheetPage() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [status, setStatus] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [approveEntry, setApproveEntry] = useState<number | null>(null);

  const { data: entries = [] } = useTimesheetEntries({
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    status: status || undefined,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Табель</h1>
        <button onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          + Новий запис
        </button>
      </div>

      {showForm && <TimesheetEntryForm onClose={() => setShowForm(false)} />}
      {approveEntry !== null && <ApprovalModal entryId={approveEntry} onClose={() => setApproveEntry(null)} />}

      <div className="flex gap-3 mb-4">
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <span className="self-center text-slate-400">—</span>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Всі статуси</option>
          <option value="PENDING">Очікує</option>
          <option value="APPROVED">Затверджено</option>
          <option value="REJECTED">Відхилено</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Дата</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Працівник</th>
              <th className="text-right px-4 py-3 font-medium text-slate-600">Годин</th>
              <th className="text-left px-4 py-3 font-medium text-slate-600">Статус</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {entries.map((e) => (
              <tr key={e.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">{e.date}</td>
                <td className="px-4 py-3 text-slate-600">#{e.employee_id}</td>
                <td className="px-4 py-3 text-right font-medium">
                  {e.hours}
                  {e.original_hours && <span className="text-slate-400 text-xs ml-2">(було: {e.original_hours})</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[e.status]}`}>
                    {e.status === "PENDING" ? "Очікує" : e.status === "APPROVED" ? "Затверджено" : "Відхилено"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {e.status === "PENDING" && (
                    <button onClick={() => setApproveEntry(e.id)} className="text-blue-600 hover:underline text-xs">Затвердити</button>
                  )}
                </td>
              </tr>
            ))}
            {entries.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Записів немає</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
