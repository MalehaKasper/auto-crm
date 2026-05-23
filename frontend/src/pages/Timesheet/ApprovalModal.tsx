import { useState } from "react";
import { useApproveTimesheetEntry } from "../../api/timesheet";

interface Props { entryId: number; onClose: () => void; }

export function ApprovalModal({ entryId, onClose }: Props) {
  const approve = useApproveTimesheetEntry();
  const [corrected, setCorrected] = useState("");

  const handleApprove = async () => {
    await approve.mutateAsync({ id: entryId, hours: corrected ? Number(corrected) : undefined });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl border border-slate-200 p-6 w-80 space-y-4">
        <h2 className="text-lg font-semibold text-slate-800">Затвердження запису #{entryId}</h2>
        <div>
          <label className="block text-sm font-medium text-slate-600 mb-1">Коригування годин (необов.)</label>
          <input
            type="number"
            step="0.5"
            min="0"
            value={corrected}
            onChange={(e) => setCorrected(e.target.value)}
            placeholder="Залиш пустим щоб затвердити без змін"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-3">
          <button onClick={handleApprove} className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
            Затвердити
          </button>
          <button onClick={onClose} className="px-4 py-2 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            Скасувати
          </button>
        </div>
      </div>
    </div>
  );
}
