import { useState } from "react";
import { Link } from "react-router-dom";
import { useClients, useCreateClient } from "../../api/clients";
import { useBreadcrumb } from "../../context/BreadcrumbContext";

export function ClientList() {
  useBreadcrumb([{ label: "Клієнти" }]);
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const { data: clients, isLoading } = useClients(search || undefined);
  const createClient = useCreateClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createClient.mutateAsync({ name: newName, phone: newPhone || undefined });
    setShowCreate(false);
    setNewName("");
    setNewPhone("");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Клієнти</h1>
        <button onClick={() => setShowCreate(true)} className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">
          + Новий клієнт
        </button>
      </div>

      <div className="flex gap-2 mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Пошук за ім'ям або телефоном..."
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          onKeyDown={(e) => e.key === "Enter" && setSearch(q)} />
        <button onClick={() => setSearch(q)} className="bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg text-sm font-medium">Пошук</button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white rounded-xl border border-slate-200 p-4 mb-4 flex gap-3 flex-wrap items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Ім'я *</label>
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} required
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Телефон</label>
            <input type="tel" value={newPhone} onChange={(e) => setNewPhone(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500" />
          </div>
          <button type="submit" className="bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-800">Зберегти</button>
          <button type="button" onClick={() => setShowCreate(false)} className="text-sm text-slate-500 hover:text-slate-800">Скасувати</button>
        </form>
      )}

      {isLoading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />)}</div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {!clients?.length ? (
            <div className="py-12 text-center text-slate-400">Клієнтів не знайдено</div>
          ) : (
            clients.map((c) => (
              <Link key={c.id} to={`/clients/${c.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-slate-900">{c.name}</div>
                  <div className="text-sm text-slate-500">{c.phone ?? "—"}</div>
                </div>
                {c.user_id && <span className="text-xs text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Сайт</span>}
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
