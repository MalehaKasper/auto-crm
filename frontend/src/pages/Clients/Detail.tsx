import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useClient, useClientWorkOrders } from "../../api/clients";
import { useClientNotes, useCreateNote, useUpdateNote, useDeleteNote } from "../../api/client_notes";
import type { ClientNote } from "../../api/client_notes";
import { NoteEditor } from "../../components/NoteEditor";
import { NoteHistoryModal } from "../../components/NoteHistoryModal";
import { useBreadcrumb } from "../../context/BreadcrumbContext";
import toast from "react-hot-toast";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Чернетка", IN_PROGRESS: "В роботі", READY_FOR_PAYMENT: "До оплати", CLOSED: "Закрито",
};

type Tab = "orders" | "notes";

export function ClientDetail() {
  const { id } = useParams<{ id: string }>();
  const clientId = Number(id);
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("orders");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [historyNoteId, setHistoryNoteId] = useState<number | null>(null);

  const { data: client, isLoading } = useClient(clientId);
  useBreadcrumb([{ label: "Клієнти", href: "/clients" }, { label: client?.name ?? `Клієнт #${id}` }]);
  const { data: orders } = useClientWorkOrders(clientId);
  const { data: notes } = useClientNotes(clientId);
  const createNote = useCreateNote(clientId);
  const deleteNote = useDeleteNote(clientId);

  if (isLoading) return <div className="animate-pulse h-48 bg-slate-100 rounded-xl" />;
  if (!client) return <div className="text-slate-500">Клієнта не знайдено</div>;

  return (
    <div className="max-w-2xl">
      <button onClick={() => navigate("/clients")} className="text-sm text-slate-500 hover:text-slate-800 mb-4 block">← Назад</button>
      <h1 className="text-2xl font-bold text-slate-900 mb-1">{client.name}</h1>
      <div className="text-slate-500 text-sm mb-6 space-x-3">
        {client.phone && <span>{client.phone}</span>}
        {client.email && <span>{client.email}</span>}
        {client.user_id && <span className="text-blue-600">Прив'язаний до сайту</span>}
      </div>

      <div className="flex border-b border-slate-200 mb-4">
        {(["orders", "notes"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
              tab === t ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {t === "orders" ? "Наряди" : `Нотатки${notes?.length ? ` (${notes.length})` : ""}`}
          </button>
        ))}
      </div>

      {tab === "orders" && (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
          {!orders?.length ? (
            <div className="py-8 text-center text-slate-400 text-sm">Нарядів не знайдено</div>
          ) : (
            orders.map((o: { id: number; status: string; vehicle_make?: string; vehicle_model?: string; created_at: string }) => (
              <Link key={o.id} to={`/work-orders/${o.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-slate-900">#{o.id} — {o.vehicle_make} {o.vehicle_model}</div>
                  <div className="text-xs text-slate-500">{new Date(o.created_at).toLocaleDateString("uk-UA")}</div>
                </div>
                <span className="text-xs text-slate-500">{STATUS_LABELS[o.status]}</span>
              </Link>
            ))
          )}
        </div>
      )}

      {tab === "notes" && (
        <div className="space-y-3">
          {creating ? (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <NoteEditor
                onSave={async (content) => {
                  await createNote.mutateAsync({ content });
                  toast.success("Нотатку збережено");
                  setCreating(false);
                }}
                onCancel={() => setCreating(false)}
                loading={createNote.isPending}
              />
            </div>
          ) : (
            <button
              onClick={() => setCreating(true)}
              className="px-4 py-2 rounded-lg border border-dashed border-slate-300 text-sm text-slate-500 hover:border-blue-400 hover:text-blue-600 w-full"
            >
              + Додати нотатку
            </button>
          )}

          {!notes?.length && !creating && (
            <div className="py-6 text-center text-slate-400 text-sm">Нотаток немає</div>
          )}

          {notes?.map((note: ClientNote) => (
            <NoteCard
              key={note.id}
              note={note}
              clientId={clientId}
              editingId={editingId}
              onEdit={setEditingId}
              onDelete={(nid) => deleteNote.mutate(nid)}
              onShowHistory={setHistoryNoteId}
            />
          ))}
        </div>
      )}

      {historyNoteId && (
        <NoteHistoryModal
          clientId={clientId}
          noteId={historyNoteId}
          onClose={() => setHistoryNoteId(null)}
        />
      )}
    </div>
  );
}

function NoteCard({
  note, clientId, editingId, onEdit, onDelete, onShowHistory,
}: {
  note: ClientNote;
  clientId: number;
  editingId: number | null;
  onEdit: (id: number | null) => void;
  onDelete: (id: number) => void;
  onShowHistory: (id: number) => void;
}) {
  const updateNote = useUpdateNote(clientId, note.id);
  const isEditing = editingId === note.id;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4">
      {isEditing ? (
        <NoteEditor
          initialValue={note.content}
          onSave={async (content) => {
            await updateNote.mutateAsync(content);
            onEdit(null);
          }}
          onCancel={() => onEdit(null)}
          loading={updateNote.isPending}
        />
      ) : (
        <>
          <p className="text-sm text-slate-800 whitespace-pre-wrap mb-3">{note.content}</p>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <div className="space-x-2">
              <span>{note.created_by_name ?? "Система"}</span>
              <span>·</span>
              <span>{note.created_at ? new Date(note.created_at).toLocaleString("uk-UA") : "—"}</span>
              {note.updated_at && (
                <button onClick={() => onShowHistory(note.id)} className="text-blue-500 hover:underline">
                  редаговано
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={() => onEdit(note.id)} className="hover:text-slate-700">Редагувати</button>
              <button
                onClick={() => window.confirm("Видалити нотатку?") && onDelete(note.id)}
                className="hover:text-red-500"
              >
                Видалити
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
