import { useState, useEffect } from "react";
import { useWarehouses, useCreateWarehouse, useUpdateWarehouse } from "../../api/warehouses";

interface Props {
  editId: number | null;
  onClose: () => void;
}

export function WarehouseForm({ editId, onClose }: Props) {
  const { data: warehouses = [] } = useWarehouses();
  const create = useCreateWarehouse();
  const update = useUpdateWarehouse();
  const existing = warehouses.find((w) => w.id === editId);

  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");

  useEffect(() => {
    setName(existing?.name ?? "");
    setDescription(existing?.description ?? "");
  }, [editId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) {
      await update.mutateAsync({ id: editId, name, description: description || undefined });
    } else {
      await create.mutateAsync({ name, description: description || undefined });
    }
    onClose();
  };

  return (
    <div className="mb-6 bg-white border border-slate-200 rounded-xl p-5">
      <h2 className="text-lg font-semibold text-slate-700 mb-4">{editId ? "Редагувати склад" : "Новий склад"}</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Назва</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Опис</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-3">
          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            Зберегти
          </button>
          <button type="button" onClick={onClose} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            Скасувати
          </button>
        </div>
      </form>
    </div>
  );
}
