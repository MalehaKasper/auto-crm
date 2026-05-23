import { useState } from "react";
import { Link } from "react-router-dom";
import { useCatalogListings } from "../../api/catalog_listings";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: "bg-green-100 text-green-700",
  RESERVED: "bg-yellow-100 text-yellow-700",
  SOLD: "bg-slate-100 text-slate-500",
  CLOSED: "bg-red-100 text-red-500",
};

const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Доступно", RESERVED: "Резерв", SOLD: "Продано", CLOSED: "Закрито",
};

export function ListingsIndex() {
  useBreadcrumb([{ label: "Каталог авто" }]);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const { data: listings, isLoading } = useCatalogListings({
    type: type || undefined,
    status: status || undefined,
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Оголошення</h1>
        <Link
          to="/catalog/new"
          className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
        >
          + Нове оголошення
        </Link>
      </div>

      <div className="flex gap-3 mb-4">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">Всі типи</option>
          <option value="SALE">Продаж</option>
          <option value="WANTED">Викуп</option>
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
        >
          <option value="">Всі статуси</option>
          <option value="AVAILABLE">Доступно</option>
          <option value="RESERVED">Резерв</option>
          <option value="SOLD">Продано</option>
          <option value="CLOSED">Закрито</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        {isLoading && <div className="py-8 text-center text-slate-400 text-sm">Завантаження...</div>}
        {!isLoading && !listings?.length && (
          <div className="py-8 text-center text-slate-400 text-sm">Оголошень не знайдено</div>
        )}
        {listings?.map((l) => (
          <Link key={l.id} to={`/catalog/${l.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
            <div>
              <div className="font-medium text-slate-900">{l.make} {l.model} {l.year}</div>
              <div className="text-xs text-slate-500">
                {l.type === "SALE" ? "Продаж" : "Викуп"}
                {l.price ? ` · ${Number(l.price).toLocaleString("uk-UA")} грн` : ""}
                {l.photos.length > 0 ? ` · ${l.photos.length} фото` : ""}
              </div>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${STATUS_COLORS[l.status] ?? ""}`}>
              {STATUS_LABELS[l.status] ?? l.status}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
