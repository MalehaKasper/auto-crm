import { useState, useRef, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useWorkOrder, useUpdateWorkOrder, useAddWorkOrderItem, useDeleteWorkOrderItem } from "../../api/work_orders";
import { useParts, type Part } from "../../api/parts";
import { useWarehouses } from "../../api/warehouses";
import { useBreadcrumb } from "../../context/BreadcrumbContext";
import toast from "react-hot-toast";

interface AnalogSuggestion {
  part_id: number;
  part_name: string;
  part_number: string;
  warehouse_id: number;
  warehouse_name: string;
  available_quantity: number;
}

const NEXT_STATUS: Record<string, string[]> = {
  DRAFT: ["IN_PROGRESS"],
  IN_PROGRESS: ["DRAFT", "READY_FOR_PAYMENT"],
  READY_FOR_PAYMENT: ["IN_PROGRESS"],
  CLOSED: [],
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Чернетка",
  IN_PROGRESS: "В роботі",
  READY_FOR_PAYMENT: "До оплати",
  CLOSED: "Закрито",
};

const BLANK_ITEM = { item_type: "SERVICE", name: "", quantity: 1, unit_price: 0, part_id: null as number | null, warehouse_id: null as number | null };

export function WorkOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const woId = Number(id);
  useBreadcrumb([{ label: "Наряди", href: "/work-orders" }, { label: `Наряд #${id}` }]);
  const navigate = useNavigate();
  const { data: wo, isLoading } = useWorkOrder(woId);
  const update = useUpdateWorkOrder(woId);
  const addItem = useAddWorkOrderItem(woId);
  const deleteItem = useDeleteWorkOrderItem(woId);

  const [newItem, setNewItem] = useState(BLANK_ITEM);
  const [partSearch, setPartSearch] = useState("");
  const [showPartDropdown, setShowPartDropdown] = useState(false);
  const [stockError, setStockError] = useState<{ message: string; available: number; analogs: AnalogSuggestion[] } | null>(null);
  const [serviceRecordWarning, setServiceRecordWarning] = useState(false);
  const partSearchRef = useRef<HTMLDivElement>(null);

  const { data: parts = [] } = useParts(partSearch.length >= 2 ? partSearch : undefined);
  const { data: warehouses = [] } = useWarehouses();

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (partSearchRef.current && !partSearchRef.current.contains(e.target as Node)) {
        setShowPartDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (isLoading) return <div className="animate-pulse h-64 bg-slate-100 rounded-xl" />;
  if (!wo) return <div className="text-slate-500">Наряд не знайдено</div>;

  const handleStatusChange = async (newStatus: string) => {
    try {
      const result = await update.mutateAsync({ status: newStatus });
      if (result.warning === "service_record_write_failed") {
        setServiceRecordWarning(true);
      }
      toast.success("Статус оновлено");
      if (newStatus === "READY_FOR_PAYMENT" && wo.invoice_id) {
        navigate(`/invoices/${wo.invoice_id}`);
      }
    } catch {
      toast.error("Помилка. Спробуйте ще раз");
    }
  };

  const selectPart = (part: Part) => {
    setNewItem((p) => ({ ...p, part_id: part.id, name: part.name, unit_price: Number(part.sale_price) }));
    setPartSearch(part.name);
    setShowPartDropdown(false);
    setStockError(null);
  };

  const selectAnalog = (a: AnalogSuggestion) => {
    setNewItem((p) => ({ ...p, part_id: a.part_id, name: a.part_name, warehouse_id: a.warehouse_id }));
    setPartSearch(a.part_name);
    setStockError(null);
  };

  const handleTypeChange = (type: string) => {
    setNewItem({ ...BLANK_ITEM, item_type: type });
    setPartSearch("");
    setStockError(null);
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setStockError(null);
    try {
      await addItem.mutateAsync(newItem);
      setNewItem(BLANK_ITEM);
      setPartSearch("");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number; data?: { detail?: { message: string; available_quantity: number; analogs: AnalogSuggestion[] } } } };
      if (axiosErr.response?.status === 409) {
        const detail = axiosErr.response.data?.detail;
        if (detail) {
          setStockError({ message: detail.message, available: detail.available_quantity, analogs: detail.analogs ?? [] });
        }
      }
    }
  };

  const canEdit = wo.status === "DRAFT" || wo.status === "IN_PROGRESS";
  const total = wo.items.reduce((sum, i) => sum + Number(i.quantity) * Number(i.unit_price), 0);
  const isPart = newItem.item_type === "PART";

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/work-orders")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Назад</button>

      {serviceRecordWarning && (
        <div className="mb-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800">
          <span className="shrink-0 font-semibold">⚠</span>
          <span className="flex-1">Не вдалося записати в сервісну книгу клієнта. Перевірте підключення до сайту або додайте запис вручну.</span>
          <button onClick={() => setServiceRecordWarning(false)} className="shrink-0 text-amber-600 hover:text-amber-800 font-bold">✕</button>
        </div>
      )}

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Наряд #{wo.id}</h1>
          <p className="text-slate-500 text-sm mt-1">
            {wo.vehicle_make} {wo.vehicle_model} {wo.vehicle_year && `(${wo.vehicle_year})`} {wo.vehicle_plate && `· ${wo.vehicle_plate}`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {NEXT_STATUS[wo.status]?.map((s) => (
            <button key={s} onClick={() => handleStatusChange(s)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-blue-700 text-white hover:bg-blue-800">
              → {STATUS_LABELS[s]}
            </button>
          ))}
          {wo.invoice_id && (
            <Link to={`/invoices/${wo.invoice_id}`} className="px-3 py-1.5 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:border-blue-500">
              Рахунок #{wo.invoice_id}
            </Link>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 mb-6">
        <div className="px-5 py-4 border-b border-slate-100 font-medium text-slate-700">Позиції</div>
        <div className="divide-y divide-slate-100">
          {wo.items.map((item) => (
            <div key={item.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <span className="text-xs bg-slate-100 text-slate-500 rounded px-1.5 py-0.5 mr-2">{item.item_type}</span>
                <span className="text-slate-900">{item.name}</span>
                {item.item_type === "PART" && item.warehouse_id && (
                  <span className="ml-2 text-xs text-slate-400">
                    · {warehouses.find((w) => w.id === item.warehouse_id)?.name ?? `Склад #${item.warehouse_id}`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4">
                <span className="text-slate-500 text-sm">{item.quantity} × {Number(item.unit_price).toLocaleString("uk-UA")} грн</span>
                <span className="font-medium">{(Number(item.quantity) * Number(item.unit_price)).toLocaleString("uk-UA")} грн</span>
                {canEdit && (
                  <button onClick={() => deleteItem.mutate(item.id)} className="text-red-400 hover:text-red-600 text-sm">✕</button>
                )}
              </div>
            </div>
          ))}
          <div className="px-5 py-3 flex justify-end font-bold text-slate-900">
            Разом: {total.toLocaleString("uk-UA")} грн
          </div>
        </div>

        {canEdit && (
          <form onSubmit={handleAddItem} className="px-5 py-4 border-t border-slate-100 space-y-3">
            {/* Stock error + analog suggestions */}
            {stockError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm">
                <p className="text-red-700 font-medium mb-1">
                  Недостатньо запасів. Доступно: {stockError.available.toFixed(3)}
                </p>
                {stockError.analogs.length > 0 && (
                  <div>
                    <p className="text-red-600 text-xs mb-2">Доступні аналоги:</p>
                    <div className="space-y-1">
                      {stockError.analogs.map((a, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => selectAnalog(a)}
                          className="block w-full text-left px-3 py-1.5 bg-white border border-red-200 rounded text-xs hover:bg-red-50 text-slate-700"
                        >
                          <span className="font-medium">{a.part_name}</span>
                          <span className="text-slate-400 ml-1">({a.part_number})</span>
                          <span className="text-green-600 ml-2">↳ {a.warehouse_name}: {a.available_quantity.toFixed(3)} шт.</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex gap-3 flex-wrap items-start">
              {/* Type selector */}
              <select value={newItem.item_type} onChange={(e) => handleTypeChange(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="SERVICE">Послуга</option>
                <option value="PART">Запчастина</option>
              </select>

              {isPart ? (
                /* Part picker */
                <div className="flex-1 min-w-40 relative" ref={partSearchRef}>
                  <input
                    placeholder="Пошук запчастини..."
                    value={partSearch}
                    onChange={(e) => { setPartSearch(e.target.value); setShowPartDropdown(true); setNewItem((p) => ({ ...p, part_id: null, name: e.target.value })); }}
                    onFocus={() => setShowPartDropdown(true)}
                    required
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                  {showPartDropdown && parts.length > 0 && (
                    <div className="absolute z-10 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {parts.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={() => selectPart(p)}
                          className="block w-full text-left px-3 py-2 text-sm hover:bg-slate-50"
                        >
                          <span className="font-medium text-slate-800">{p.name}</span>
                          <span className="text-slate-400 text-xs ml-2">{p.part_number}</span>
                          {p.low_stock && <span className="ml-2 text-xs text-amber-600">↓ мало</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Service name */
                <input placeholder="Назва" value={newItem.name} onChange={(e) => setNewItem((p) => ({ ...p, name: e.target.value }))} required
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm min-w-40" />
              )}

              {/* Quantity */}
              <input type="number" placeholder="Кількість" value={newItem.quantity} min={0.001} step={0.001}
                onChange={(e) => setNewItem((p) => ({ ...p, quantity: Number(e.target.value) }))}
                className="w-28 border border-slate-300 rounded-lg px-3 py-2 text-sm" />

              {/* Price */}
              <input type="number" placeholder="Ціна" value={newItem.unit_price} min={0} step={0.01}
                onChange={(e) => setNewItem((p) => ({ ...p, unit_price: Number(e.target.value) }))}
                className="w-32 border border-slate-300 rounded-lg px-3 py-2 text-sm" />

              <button type="submit" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
                + Додати
              </button>
            </div>

            {/* Warehouse picker — only for PART */}
            {isPart && (
              <div className="flex items-center gap-3">
                <label className="text-sm text-slate-600 shrink-0">Склад:</label>
                <select
                  value={newItem.warehouse_id ?? ""}
                  onChange={(e) => setNewItem((p) => ({ ...p, warehouse_id: e.target.value ? Number(e.target.value) : null }))}
                  required={isPart}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">Обери склад...</option>
                  {warehouses.filter((w) => w.is_active).map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
