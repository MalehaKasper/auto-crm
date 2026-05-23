import { useState } from "react";
import { useOpenSessions, useOpenSession, useCloseSession, useAddCashTransaction } from "../../api/cash";
import { useBreadcrumb } from "../../context/BreadcrumbContext";
import toast from "react-hot-toast";

export function CashRegister() {
  useBreadcrumb([{ label: "Каса" }]);
  const { data: sessions, isLoading } = useOpenSessions();
  const openSession = useOpenSession();
  const closeSession = useCloseSession();
  const addTx = useAddCashTransaction();

  const [openingBalance, setOpeningBalance] = useState("0");
  const [closingBalance, setClosingBalance] = useState("");
  const [cashOutAmount, setCashOutAmount] = useState("");
  const [cashOutDesc, setCashOutDesc] = useState("");
  const [closedSummary, setClosedSummary] = useState<null | { discrepancy: string; expected_balance: string }>(null);
  const [error, setError] = useState("");

  const activeSession = sessions?.[0] ?? null;

  const handleOpen = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await openSession.mutateAsync(Number(openingBalance));
      toast.success("Касу відкрито");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg ?? "Помилка відкриття каси");
      toast.error(msg ?? "Помилка відкриття каси");
    }
  };

  const handleClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    setError("");
    try {
      const result = await closeSession.mutateAsync({ sessionId: activeSession.id, closing_balance: Number(closingBalance) });
      setClosedSummary({ discrepancy: result.discrepancy ?? "0", expected_balance: result.expected_balance ?? "0" });
      toast.success("Зміну закрито");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg ?? "Помилка закриття зміни");
      toast.error(msg ?? "Помилка закриття зміни");
    }
  };

  const handleCashOut = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    setError("");
    try {
      await addTx.mutateAsync({ sessionId: activeSession.id, amount: Number(cashOutAmount), description: cashOutDesc });
      setCashOutAmount("");
      setCashOutDesc("");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setError(msg ?? "Помилка транзакції");
    }
  };

  if (isLoading) return <div className="animate-pulse h-64 bg-slate-100 rounded-xl" />;

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Каса</h1>

      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {closedSummary && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
          <h3 className="font-semibold text-green-800 mb-2">Зміну закрито</h3>
          <div className="text-sm text-green-700 space-y-1">
            <div>Очікуваний залишок: <strong>{Number(closedSummary.expected_balance).toLocaleString("uk-UA")} грн</strong></div>
            <div>Розбіжність: <strong className={Number(closedSummary.discrepancy) !== 0 ? "text-red-600" : ""}>
              {Number(closedSummary.discrepancy).toLocaleString("uk-UA")} грн
            </strong></div>
          </div>
          <button onClick={() => setClosedSummary(null)} className="mt-3 text-sm text-green-700 underline">Закрити</button>
        </div>
      )}

      {!activeSession ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Відкрити зміну</h2>
          <form onSubmit={handleOpen} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Початковий залишок готівки (грн)</label>
              <input type="number" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} min={0} step={0.01}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
            </div>
            <button type="submit" disabled={openSession.isPending}
              className="w-full bg-green-600 text-white py-3 rounded-xl font-medium hover:bg-green-700 disabled:opacity-50">
              {openSession.isPending ? "Відкриття..." : "Відкрити касу"}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-slate-900">Каса відкрита</h2>
              <span className="text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">Активна</span>
            </div>
            <div className="text-sm text-slate-500">
              Відкрита: {new Date(activeSession.opened_at).toLocaleString("uk-UA")} ·
              Початковий залишок: {Number(activeSession.opening_balance).toLocaleString("uk-UA")} грн
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-medium text-slate-700 mb-3">Видаток готівки</h3>
            <form onSubmit={handleCashOut} className="flex gap-3 flex-wrap">
              <input type="number" placeholder="Сума" value={cashOutAmount} onChange={(e) => setCashOutAmount(e.target.value)} required min={0.01} step={0.01}
                className="w-32 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
              <input type="text" placeholder="Опис" value={cashOutDesc} onChange={(e) => setCashOutDesc(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
              <button type="submit" className="bg-slate-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800">Провести</button>
            </form>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-medium text-slate-700 mb-3">Закрити зміну</h3>
            <form onSubmit={handleClose} className="space-y-3">
              <div>
                <label className="block text-sm text-slate-600 mb-1">Фактичний залишок готівки</label>
                <input type="number" value={closingBalance} onChange={(e) => setClosingBalance(e.target.value)} required min={0} step={0.01}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
              </div>
              <button type="submit" disabled={closeSession.isPending}
                className="w-full bg-slate-700 text-white py-2.5 rounded-lg font-medium hover:bg-slate-800 disabled:opacity-50">
                {closeSession.isPending ? "Закриття..." : "Закрити зміну"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
