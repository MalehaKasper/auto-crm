import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useCatalogListing, useUpdateListing, useDeleteListing, useRequestUploadUrl, useRegisterPhoto, useDeletePhoto } from "../../api/catalog_listings";
import { useCatalogInquiries } from "../../api/catalog_inquiries";
import { useBreadcrumb } from "../../context/BreadcrumbContext";
import toast from "react-hot-toast";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  AVAILABLE: ["RESERVED", "SOLD", "CLOSED"],
  RESERVED: ["AVAILABLE", "SOLD", "CLOSED"],
  SOLD: ["AVAILABLE"],
  CLOSED: ["AVAILABLE"],
};

const STATUS_LABELS: Record<string, string> = {
  AVAILABLE: "Доступно", RESERVED: "Резерв", SOLD: "Продано", CLOSED: "Закрито",
};

export function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: listing, isLoading } = useCatalogListing(id!);
  useBreadcrumb([{ label: "Каталог авто", href: "/catalog" }, { label: listing ? `${listing.make} ${listing.model}` : `Оголошення #${id}` }]);
  const { data: inquiries } = useCatalogInquiries({ listing_id: id });
  const updateListing = useUpdateListing(id!);
  const deleteListing = useDeleteListing();
  const requestUploadUrl = useRequestUploadUrl(id!);
  const registerPhoto = useRegisterPhoto(id!);
  const deletePhoto = useDeletePhoto(id!);
  const [uploading, setUploading] = useState(false);

  if (isLoading) return <div className="animate-pulse h-48 bg-slate-100 rounded-xl" />;
  if (!listing) return <div className="text-slate-500">Оголошення не знайдено</div>;

  const handleStatusChange = async (newStatus: string) => {
    try {
      await updateListing.mutateAsync({ status: newStatus });
      toast.success("Статус оновлено");
    } catch {
      toast.error("Помилка. Спробуйте ще раз");
    }
  };

  const handlePhotoUpload = async (file: File) => {
    setUploading(true);
    try {
      const { presigned_url, public_url, key } = await requestUploadUrl.mutateAsync({
        filename: file.name,
        content_type: file.type,
      });
      await fetch(presigned_url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      await registerPhoto.mutateAsync({ key, public_url });
    } finally {
      setUploading(false);
    }
  };

  const transitions = ALLOWED_TRANSITIONS[listing.status] ?? [];

  return (
    <div className="max-w-3xl">
      <button onClick={() => navigate("/catalog")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Назад</button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{listing.make} {listing.model} {listing.year}</h1>
          <div className="text-slate-500 text-sm mt-1">
            {listing.type === "SALE" ? "Продаж" : "Викуп"}
            {listing.price ? ` · ${Number(listing.price).toLocaleString("uk-UA")} грн` : ""}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {transitions.length > 0 && (
            <select
              value={listing.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
            >
              <option value={listing.status}>{STATUS_LABELS[listing.status]}</option>
              {transitions.map((s) => (
                <option key={s} value={s}>{STATUS_LABELS[s]}</option>
              ))}
            </select>
          )}
          <Link to={`/catalog/${id}/edit`} className="px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50">
            Редагувати
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <p className="text-sm text-slate-700 whitespace-pre-wrap">{listing.description}</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-slate-700">Фото ({listing.photos.length})</h2>
          <label className="cursor-pointer px-3 py-1.5 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
            {uploading ? "Завантаження..." : "+ Додати фото"}
            <input type="file" accept="image/*" className="hidden" disabled={uploading}
              onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])} />
          </label>
        </div>
        {listing.photos.length === 0 ? (
          <div className="text-sm text-slate-400">Фото не додані</div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {listing.photos.map((url, i) => (
              <div key={i} className="relative group">
                <img src={url} alt="" className="w-full h-32 object-cover rounded-lg" />
                <button
                  onClick={() => {
                    const key = url.split("/").slice(-2).join("/");
                    deletePhoto.mutate(key);
                  }}
                  className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded px-1.5 py-0.5 opacity-0 group-hover:opacity-100"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <h2 className="font-semibold text-slate-700 mb-2">
          Заявки ({inquiries?.length ?? 0})
        </h2>
        {inquiries?.length ? (
          <div className="space-y-1">
            {inquiries.map((inq) => (
              <Link key={inq.id} to={`/catalog/inquiries/${inq.id}`} className="flex items-center justify-between py-1 text-sm hover:text-blue-600">
                <span>{inq.name} · {inq.type}</span>
                <span className="text-xs text-slate-400">{inq.status}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-sm text-slate-400">Заявок немає</div>
        )}
      </div>
    </div>
  );
}
