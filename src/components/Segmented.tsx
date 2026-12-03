// Groupe de gros boutons à choix unique
export default function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={`btn flex-1 border-2 ${o.value === value ? 'border-ink bg-ink text-white' : 'border-stone-300 bg-white'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
