import { useState } from "react";
import { useInventoryTransactions } from "../../api/inventory";

const TX_LABELS: Record<string, string> = {
  INCOME: "Прихід",
  RESERVATION: "Резерв",
  RELEASE: "Звільнення",
  WRITE_OFF_WORK: "Списання (робота)",
  WRITE_OFF_DEFECT: "Списання (брак)",
  WRITE_OFF_CONSUMPTION: "Списання (розхід)",
  WRITE_OFF_REVERSAL: "Відновлення",
  ADJUSTMENT: "Коригування",
};

const TX_COLORS: Record<string, string> = {
  INCOME: "bg-green-100 text-green-700",
  RESERVATION: "bg-yellow-100 text-yellow-700",
  RELEASE: "bg-slate-100 text-slate-600",
  WRITE_OFF_WORK: "bg-orange-100 text-orange-700",
  WRITE_OFF_DEFECT: "bg-red-100 text-red-700",
  WRITE_OFF_CONSUMPTION: "bg-red-100 text-red-700",
  WRITE_OFF_REVERSAL: "bg-blue-100 text-blue-700",
  ADJUSTMENT: "bg-purple-100 text-purple-700",
};

export function TransactionLog() {
  const [partId, setPartId] = useState("");
  const { data: txs = [], isLoading } = useInventoryTransactions(
    partId ? { part_id: Number(partId) } : undefined
  );

  return (
    <div>
      <div className="mb-4">
        <input
          value={partId}
          onChange={(e) => setPartId(e.target.value)}
          placeholder="Фільтр за ID запчастини..."
          className="border border-slate-200 rounded-lg px-3 py-2 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      {isLoading ? (
        <p className="text-slate-400 text-sm">Завантаження...</p>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Дата</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Тип</th>
                <th className="text-right px-4 py-3 font-medium text-slate-600">Δ Кількість</th>
                <th className="text-left px-4 py-3 font-medium text-slate-600">Примітка</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {txs.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-500">{new Date(tx.created_at).toLocaleString("uk")}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TX_COLORS[tx.type] ?? "bg-slate-100 text-slate-600"}`}>
                      {TX_LABELS[tx.type] ?? tx.type}
                    </span>
                  </td>
                  <td className={`px-4 py-3 text-right font-mono font-semibold ${Number(tx.quantity_delta) >= 0 ? "text-green-600" : "text-red-600"}`}>
                    {Number(tx.quantity_delta) >= 0 ? "+" : ""}{tx.quantity_delta}
                  </td>
                  <td className="px-4 py-3 text-slate-500">{tx.notes || "—"}</td>
                </tr>
              ))}
              {txs.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">Транзакцій немає</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
