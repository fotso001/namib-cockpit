// Écran temporaire : décrit ce qu'il reste à construire pour un module.
export default function ModulePlaceholder({ title, todo }: { title: string; todo: string[] }) {
  return (
    <div className="card">
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <p className="mt-1 text-stone-600">Module à construire. Prévu :</p>
      <ul className="mt-3 list-disc space-y-1 pl-6 text-lg">
        {todo.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
