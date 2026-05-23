import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useInvoice, useCancelInvoice, useAddPayment } from "../../api/invoices";
import { useBreadcrumb } from "../../context/BreadcrumbContext";
import toast from "react-hot-toast";

const STATUS_LABELS: Record<string, string> = {
  UNPAID: "Не оплачено", PARTIALLY_PAID: "Частково", PAID: "Оплачено", CANCELLED: "Скасовано",
};

export function InvoiceDetail() {
  const { id } = useParams<{ id: string }>();
  useBreadcrumb([{ label: "Рахунки", href: "/invoices" }, { label: `Рахунок #${id}` }]);
  const invId = Number(id);
  const navigate = useNavigate();
  const { data: inv, isLoading } = useInvoice(invId);
  const cancel = useCancelInvoice(invId);
  const addPayment = useAddPayment();

  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("CASH");
  const [payError, setPayError] = useState("");

  if (isLoading) return <div className="animate-pulse h-64 bg-slate-100 rounded-xl" />;
  if (!inv) return <div className="text-slate-500">Рахунок не знайдено</div>;

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError("");
    try {
      await addPayment.mutateAsync({ invoice_id: invId, amount: Number(payAmount), method: payMethod });
      setPayAmount("");
      toast.success("Оплату збережено");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setPayError(msg ?? "Помилка оплати");
      toast.error(msg ?? "Помилка оплати");
    }
  };

  const canPay = inv.status !== "PAID" && inv.status !== "CANCELLED";

  return (
    <div className="max-w-2xl">
      <button onClick={() => navigate("/invoices")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Назад</button>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Рахунок #{inv.id}</h1>
          <p className="text-slate-500 text-sm mt-1">Наряд #{inv.work_order_id} · {new Date(inv.created_at).toLocaleDateString("uk-UA")}</p>
        </div>
        <span className="text-sm font-medium px-3 py-1.5 bg-slate-100 rounded-full text-slate-700">{STATUS_LABELS[inv.status]}</span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 mb-4">
        <div className="px-5 py-4 border-b border-slate-100 font-medium text-slate-700">Позиції</div>
        <div className="divide-y divide-slate-100">
          {inv.items.map((item) => (
            <div key={item.id} className="flex justify-between px-5 py-3">
              <div>
                <span className="text-xs bg-slate-100 text-slate-500 rounded px-1.5 py-0.5 mr-2">{item.item_type}</span>
                {item.name}
                {Number(item.discount_percent) > 0 && <span className="text-xs text-green-600 ml-2">-{item.discount_percent}%</span>}
              </div>
              <span className="font-medium">{Number(item.total).toLocaleString("uk-UA")} грн</span>
            </div>
          ))}
        </div>
        <div className="px-5 py-4 border-t border-slate-100 space-y-1 text-sm">
          {Number(inv.discount_percent) > 0 && (
            <div className="flex justify-between text-green-600"><span>Знижка ({inv.discount_percent}%)</span></div>
          )}
          <div className="flex justify-between text-slate-600"><span>Підсумок</span><span>{Number(inv.subtotal).toLocaleString("uk-UA")} грн</span></div>
          {Number(inv.vat_amount) > 0 && (
            <div className="flex justify-between text-slate-600"><span>ПДВ</span><span>{Number(inv.vat_amount).toLocaleString("uk-UA")} грн</span></div>
          )}
          <div className="flex justify-between font-bold text-slate-900 text-base pt-1 border-t border-slate-100">
            <span>Разом</span><span>{Number(inv.total_amount).toLocaleString("uk-UA")} грн</span>
          </div>
        </div>
      </div>

      {canPay && (
        <div className="bg-white rounded-xl border border-slate-200 mb-4 p-5">
          <h3 className="font-medium text-slate-700 mb-3">Прийняти оплату</h3>
          <form onSubmit={handlePayment} className="flex gap-3 flex-wrap">
            <input type="number" placeholder="Сума" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required min={0.01} step={0.01}
              className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 min-w-32" />
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
              <option value="CASH">Готівка</option>
              <option value="CARD">Картка</option>
              <option value="BANK_TRANSFER">Переказ</option>
              <option value="OTHER">Інше</option>
            </select>
            <button type="submit" disabled={addPayment.isPending}
              className="bg-green-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
              Оплатити
            </button>
          </form>
          {payError && <p className="text-red-600 text-sm mt-2">{payError}</p>}
        </div>
      )}

      {inv.status !== "CANCELLED" && inv.status !== "PAID" && (
        <button onClick={() => cancel.mutate()} className="text-sm text-red-500 hover:text-red-700">Скасувати рахунок</button>
      )}
    </div>
  );
}
