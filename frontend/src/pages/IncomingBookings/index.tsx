import { useState } from "react";
import { Link } from "react-router-dom";
import {
  useIncomingBookings,
  useConfirmBooking,
  useCancelBooking,
  useConvertToWorkOrder,
  type IncomingBooking,
} from "../../api/incoming_bookings";
import { useBreadcrumb } from "../../context/BreadcrumbContext";
import toast from "react-hot-toast";

const STATUS_TABS = [
  { label: "Всі", value: undefined },
  { label: "Очікують", value: "PENDING" },
  { label: "Підтверджені", value: "CONFIRMED" },
  { label: "В роботі", value: "IN_PROGRESS" },
  { label: "Виконані", value: "COMPLETED" },
  { label: "Скасовані", value: "CANCELLED" },
];

const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  IN_PROGRESS: "bg-orange-100 text-orange-800",
  COMPLETED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Очікує",
  CONFIRMED: "Підтверджено",
  IN_PROGRESS: "В роботі",
  COMPLETED: "Виконано",
  CANCELLED: "Скасовано",
};

const SERVICE_LABEL: Record<string, string> = {
  STO: "СТО",
  TIRE: "Шиномонтаж",
};

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("uk-UA", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function CancelDialog({ onConfirm, onClose }: { onConfirm: (notes?: string) => void; onClose: () => void }) {
  const [notes, setNotes] = useState("");
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl">
        <h2 className="text-lg font-bold mb-3">Скасувати запис?</h2>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Причина скасування (необов'язково)"
          rows={3}
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 resize-none mb-4"
        />
        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm border border-slate-300 hover:bg-slate-50">Назад</button>
          <button
            onClick={() => onConfirm(notes || undefined)}
            className="px-4 py-2 rounded-lg text-sm bg-red-600 text-white hover:bg-red-700"
          >
            Скасувати запис
          </button>
        </div>
      </div>
    </div>
  );
}

function BookingRow({ booking }: { booking: IncomingBooking }) {
  const confirm = useConfirmBooking();
  const cancel = useCancelBooking();
  const convert = useConvertToWorkOrder();
  const [showCancel, setShowCancel] = useState(false);

  const handleConfirm = () => confirm.mutate(booking.id, {
    onSuccess: () => toast.success("Запис підтверджено"),
    onError: () => toast.error("Помилка. Спробуйте ще раз"),
  });
  const handleCancel = (notes?: string) => {
    cancel.mutate({ id: booking.id, notes }, {
      onSuccess: () => toast.success("Запис скасовано"),
      onError: () => toast.error("Помилка. Спробуйте ще раз"),
    });
    setShowCancel(false);
  };
  const handleConvert = () => convert.mutate(booking.id, {
    onSuccess: () => toast.success("Наряд створено"),
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      toast.error(status === 409 ? "Вже конвертовано в наряд" : "Помилка. Спробуйте ще раз");
    },
  });

  const vehicleLabel = [booking.vehicle_make, booking.vehicle_model, booking.vehicle_year]
    .filter(Boolean).join(" ") || booking.vehicle_plate || "—";

  return (
    <>
      {showCancel && <CancelDialog onConfirm={handleCancel} onClose={() => setShowCancel(false)} />}
      <tr className="border-b border-slate-100 hover:bg-slate-50">
        <td className="px-4 py-3 text-sm">
          <p className="font-medium">{booking.client_name || "—"}</p>
          <p className="text-slate-400 text-xs">{booking.phone || "—"}</p>
        </td>
        <td className="px-4 py-3 text-sm">{SERVICE_LABEL[booking.service_type] ?? booking.service_type}</td>
        <td className="px-4 py-3 text-sm">{formatDate(booking.scheduled_at)}</td>
        <td className="px-4 py-3 text-sm">
          <p>{vehicleLabel}</p>
          {booking.vehicle_plate && vehicleLabel !== booking.vehicle_plate && (
            <p className="text-slate-400 text-xs font-mono">{booking.vehicle_plate}</p>
          )}
        </td>
        <td className="px-4 py-3">
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${STATUS_BADGE[booking.status] ?? "bg-slate-100 text-slate-600"}`}>
            {STATUS_LABEL[booking.status] ?? booking.status}
          </span>
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap gap-1">
            {booking.status === "PENDING" && (
              <>
                <button
                  onClick={handleConfirm}
                  disabled={confirm.isPending}
                  className="text-xs px-2 py-1 rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 disabled:opacity-50"
                >
                  Підтвердити
                </button>
                <button
                  onClick={() => setShowCancel(true)}
                  className="text-xs px-2 py-1 rounded-lg bg-red-100 text-red-700 hover:bg-red-200"
                >
                  Скасувати
                </button>
              </>
            )}
            {booking.status === "CONFIRMED" && !booking.work_order_id && (
              <>
                <button
                  onClick={handleConvert}
                  disabled={convert.isPending}
                  className="text-xs px-2 py-1 rounded-lg bg-green-100 text-green-700 hover:bg-green-200 disabled:opacity-50"
                >
                  Створити наряд
                </button>
                <button
                  onClick={() => setShowCancel(true)}
                  className="text-xs px-2 py-1 rounded-lg bg-red-100 text-red-700 hover:bg-red-200"
                >
                  Скасувати
                </button>
              </>
            )}
            {booking.work_order_id && (
              <Link
                to={`/work-orders/${booking.work_order_id}`}
                className="text-xs px-2 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
              >
                Переглянути наряд
              </Link>
            )}
          </div>
        </td>
      </tr>
    </>
  );
}

export function IncomingBookingsList() {
  useBreadcrumb([{ label: "Вхідні заявки" }]);
  const [activeStatus, setActiveStatus] = useState<string | undefined>(undefined);
  const { data: bookings, isLoading } = useIncomingBookings(activeStatus);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Вхідні заявки</h1>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-1 mb-4 flex-wrap">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            onClick={() => setActiveStatus(tab.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeStatus === tab.value
                ? "bg-blue-700 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-slate-400 text-sm">Завантаження...</p>
      ) : !bookings?.length ? (
        <div className="text-center py-12 text-slate-400 border border-dashed border-slate-200 rounded-xl">
          <p>Заявок немає</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left bg-white rounded-xl border border-slate-200 overflow-hidden">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3">Клієнт</th>
                <th className="px-4 py-3">Послуга</th>
                <th className="px-4 py-3">Дата запису</th>
                <th className="px-4 py-3">Авто</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3">Дії</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => <BookingRow key={b.id} booking={b} />)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
