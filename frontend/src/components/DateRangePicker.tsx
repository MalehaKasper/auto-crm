interface DateRangePickerProps {
  dateFrom: string;
  dateTo: string;
  onChange: (from: string, to: string) => void;
}

function toISO(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function DateRangePicker({ dateFrom, dateTo, onChange }: DateRangePickerProps) {
  const today = new Date();

  const presets = [
    {
      label: "Цей місяць",
      fn: () => {
        const from = new Date(today.getFullYear(), today.getMonth(), 1);
        const to = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        onChange(toISO(from), toISO(to));
      },
    },
    {
      label: "3 місяці",
      fn: () => {
        const from = new Date(today);
        from.setMonth(from.getMonth() - 3);
        onChange(toISO(from), toISO(today));
      },
    },
    {
      label: "Цей рік",
      fn: () => {
        const from = new Date(today.getFullYear(), 0, 1);
        const to = new Date(today.getFullYear(), 11, 31);
        onChange(toISO(from), toISO(to));
      },
    },
  ];

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <input
        type="date"
        value={dateFrom}
        onChange={(e) => onChange(e.target.value, dateTo)}
        className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
      />
      <span className="text-slate-400 text-sm">—</span>
      <input
        type="date"
        value={dateTo}
        onChange={(e) => onChange(dateFrom, e.target.value)}
        className="border border-slate-200 rounded-lg px-3 py-1.5 text-sm"
      />
      <div className="flex gap-1">
        {presets.map((p) => (
          <button
            key={p.label}
            onClick={p.fn}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
