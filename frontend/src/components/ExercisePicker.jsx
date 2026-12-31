import { useState } from 'react'
import { Dialog } from './ui'

const ExercisePicker = ({ exercises, chosen, onPick, onClose }) => {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const found = exercises.filter(({ id, name, muscle }) => !chosen.includes(id) && `${name} ${muscle}`.toLowerCase().includes(query))

  return (
    <Dialog title="Add an exercise" onClose={onClose}>
      <input type="search" autoFocus aria-label="Search exercises" placeholder="Name or muscle" value={search} onChange={(e) => setSearch(e.target.value)} className="input" />
      <ul className="h-80 max-h-[50dvh] overflow-y-auto mt-3 -mx-2">
        {found.map(({ id, name, muscle, equipment }) => (
          <li key={id}>
            <button type="button" onClick={() => onPick(id)} className="w-full text-left px-2 py-2.5 rounded-md hover:bg-soft">
              <span className="block font-semibold">{name}</span>
              <span className="text-sm text-muted">{muscle}, {equipment.toLowerCase()}</span>
            </button>
          </li>
        ))}
        {found.length === 0 && <li className="p-6 text-center text-muted">Nothing matches. You can add your own on the Exercises page.</li>}
      </ul>
      <button type="button" onClick={onClose} className="btn w-full mt-3">Close</button>
    </Dialog>
  )
}

export default ExercisePicker
