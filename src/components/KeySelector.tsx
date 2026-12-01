import { MUSICAL_KEYS, type MusicalKey } from '../constants/music'

export interface KeySelectorProps {
  value: MusicalKey
  onChange: (key: MusicalKey) => void
}

export function KeySelector({ value, onChange }: KeySelectorProps) {
  return (
    <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
      Key
      <select
        className="rounded-lg border border-slate-300 bg-white px-3 py-2"
        value={value}
        onChange={(event) => {
          const key = MUSICAL_KEYS.find(
            (candidate) => candidate === event.currentTarget.value,
          )
          if (key) onChange(key)
        }}
      >
        {MUSICAL_KEYS.map((key) => (
          <option key={key} value={key}>
            {key}
          </option>
        ))}
      </select>
    </label>
  )
}
