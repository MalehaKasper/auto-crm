import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCatalogInquiries } from "../../api/catalog_inquiries";

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-yellow-100 text-yellow-700",
  CLOSED: "bg-slate-100 text-slate-500",
};

const STATUS_LABELS: Record<string, string> = { NEW: "Нова", IN_PROGRESS: "В роботі", CLOSED: "Закрита" };
const TYPE_LABELS: Record<string, string> = {
  BUY: "Купівля", EXCHANGE: "Обмін", QUESTION: "Питання", CALLBACK: "Передзвонити", EVALUATE: "Оцінка",
};

export function InquiriesIndex() {
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const navigate = useNavigate();
  const { data: inquiries, isLoading } = useCatalogInquiries({
    status: status || undefined,
    type: type || undefined,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Заявки з каталогу</h1>

      <div className="flex gap-3 mb-4">
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm">
          <option value="">Всі статуси</option>
          <option value="NEW">Нові</option>
          <option value="IN_PROGRESS">В роботі</option>
          <option value="CLOSED">Закриті</option>
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm">
          <option value="">Всі типи</option>
          <option value="BUY">Купівля</option>
          <option value="EXCHANGE">Обмін</option>
          <option value="QUESTION">Питання</option>
          <option value="CALLBACK">Передзвонити</option>
          <option value="EVALUATE">Оцінка</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {isLoading && <div className="py-8 text-center text-slate-400 text-sm">Завантаження...</div>}
        {!isLoading && !inquiries?.length && (
          <div className="py-8 text-center text-slate-400 text-sm">Заявок не знайдено</div>
        )}
        {inquiries?.map((inq) => (
          <div
            key={inq.id}
            onClick={() => navigate(`/catalog/inquiries/${inq.id}`)}
            className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 cursor-pointer"
          >
            <div>
              <div className="font-medium text-slate-900">{inq.name} · {inq.phone}</div>
              <div className="text-xs text-slate-500">
                {TYPE_LABELS[inq.type] ?? inq.type}
                {inq.listing_make ? ` · ${inq.listing_make} ${inq.listing_model} ${inq.listing_year}` : ""}
                {" · "}{inq.created_at ? new Date(inq.created_at).toLocaleDateString("uk-UA") : ""}
              </div>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[inq.status] ?? ""}`}>
              {STATUS_LABELS[inq.status] ?? inq.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
