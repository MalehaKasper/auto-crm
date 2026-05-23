import { useState, useEffect } from "react";

interface NoteEditorProps {
  initialValue?: string;
  onSave: (content: string) => void;
  onCancel: () => void;
  loading?: boolean;
}

export function NoteEditor({ initialValue = "", onSave, onCancel, loading }: NoteEditorProps) {
  const [content, setContent] = useState(initialValue);

  useEffect(() => {
    setContent(initialValue);
  }, [initialValue]);

  const handleCancel = () => {
    if (content !== initialValue) {
      if (!window.confirm("Відмінити зміни?")) return;
    }
    onCancel();
  };

  return (
    <div className="space-y-2">
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={4}
        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 resize-none"
        placeholder="Текст нотатки..."
        autoFocus
      />
      <div className="flex gap-2">
        <button
          onClick={() => onSave(content)}
          disabled={!content.trim() || loading}
          className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Зберігається..." : "Зберегти"}
        </button>
        <button
          onClick={handleCancel}
          className="px-4 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50"
        >
          Скасувати
        </button>
      </div>
    </div>
  );
}
