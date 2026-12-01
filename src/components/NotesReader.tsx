export interface NotesReaderProps {
  value: string
  onChange: (value: string) => void
}

export function NotesReader({ value, onChange }: NotesReaderProps) {
  return (
    <label className="flex flex-col gap-2 text-sm font-medium text-slate-700">
      Solfège sheet notes
      <textarea
        className="min-h-32 resize-y rounded-xl border border-slate-300 bg-white p-3 font-mono text-sm"
        placeholder="Paste notes, for example: DO RE MI FA SOH"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
