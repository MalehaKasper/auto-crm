import { useNoteHistory } from "../api/client_notes";

interface NoteHistoryModalProps {
  clientId: number;
  noteId: number;
  onClose: () => void;
}

export function NoteHistoryModal({ clientId, noteId, onClose }: NoteHistoryModalProps) {
  const { data: history, isLoading } = useNoteHistory(clientId, noteId);

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-900">Історія змін нотатки</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 text-xl leading-none">×</button>
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-4 space-y-4">
          {isLoading && <div className="text-sm text-slate-400">Завантаження...</div>}
          {!isLoading && !history?.length && (
            <div className="text-sm text-slate-400">Змін не було</div>
          )}
          {history?.map((entry) => (
            <div key={entry.id} className="border border-slate-100 rounded-xl p-4">
              <div className="text-xs text-slate-400 mb-2">
                {entry.changed_by_name ?? `Staff #${entry.changed_by}`}
                {" · "}
                {entry.changed_at ? new Date(entry.changed_at).toLocaleString("uk-UA") : "—"}
              </div>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{entry.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
