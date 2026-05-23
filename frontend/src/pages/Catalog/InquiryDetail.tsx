import { useParams, useNavigate, Link } from "react-router-dom";
import { useCatalogInquiry, useUpdateInquiryStatus } from "../../api/catalog_inquiries";

const TYPE_LABELS: Record<string, string> = {
  BUY: "Купівля", EXCHANGE: "Обмін", QUESTION: "Питання", CALLBACK: "Передзвонити", EVALUATE: "Оцінка",
};
const STATUS_LABELS: Record<string, string> = { NEW: "Нова", IN_PROGRESS: "В роботі", CLOSED: "Закрита" };

export function InquiryDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: inq, isLoading } = useCatalogInquiry(id!);
  const updateStatus = useUpdateInquiryStatus(id!);

  if (isLoading) return <div className="animate-pulse h-48 bg-slate-100 rounded-xl" />;
  if (!inq) return <div className="text-slate-500">Заявку не знайдено</div>;

  return (
    <div className="max-w-xl">
      <button onClick={() => navigate("/catalog/inquiries")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Назад</button>

      <div className="flex items-start justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{inq.name}</h1>
          <div className="text-slate-500 text-sm">{inq.phone}</div>
        </div>
        <select
          value={inq.status}
          onChange={(e) => updateStatus.mutate(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
        >
          {["NEW", "IN_PROGRESS", "CLOSED"].map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        <div className="px-4 py-3 flex justify-between text-sm">
          <span className="text-slate-500">Тип</span>
          <span className="font-medium">{TYPE_LABELS[inq.type] ?? inq.type}</span>
        </div>
        {inq.listing_id && (
          <div className="px-4 py-3 flex justify-between text-sm">
            <span className="text-slate-500">Оголошення</span>
            <Link to={`/catalog/${inq.listing_id}`} className="text-blue-600 font-medium hover:underline">
              {inq.listing_make} {inq.listing_model} {inq.listing_year}
            </Link>
          </div>
        )}
        {inq.offered_price && (
          <div className="px-4 py-3 flex justify-between text-sm">
            <span className="text-slate-500">Пропонована ціна</span>
            <span className="font-medium">{Number(inq.offered_price).toLocaleString("uk-UA")} грн</span>
          </div>
        )}
        {inq.message && (
          <div className="px-4 py-3 text-sm">
            <div className="text-slate-500 mb-1">Повідомлення</div>
            <p className="text-slate-800 whitespace-pre-wrap">{inq.message}</p>
          </div>
        )}
        {inq.trade_vehicle_make && (
          <div className="px-4 py-3 text-sm">
            <div className="text-slate-500 mb-1">Авто на обмін</div>
            <div className="font-medium">{inq.trade_vehicle_make} {inq.trade_vehicle_model} {inq.trade_vehicle_year}</div>
            {inq.trade_vehicle_mileage && <div className="text-slate-500">{inq.trade_vehicle_mileage.toLocaleString()} км</div>}
            {inq.trade_vehicle_plate && <div className="text-slate-500">{inq.trade_vehicle_plate}</div>}
          </div>
        )}
        <div className="px-4 py-3 flex justify-between text-sm">
          <span className="text-slate-500">Дата</span>
          <span>{inq.created_at ? new Date(inq.created_at).toLocaleString("uk-UA") : "—"}</span>
        </div>
      </div>
    </div>
  );
}
