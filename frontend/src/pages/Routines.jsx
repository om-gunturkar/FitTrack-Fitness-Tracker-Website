import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Plus, Trash2 } from 'lucide-react'
import ExercisePicker from '../components/ExercisePicker'
import { ConfirmDialog, Empty, Field, Loading, PageHeader } from '../components/ui'
import api from '../utils/api'
import { plural } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const RoutineForm = ({ routine, onSaved, onCancel }) => {
  const { exercises } = useOutletContext()
  const { busy, run } = useAction()
  const getName = (id) => exercises.find((item) => item.id === id)?.name
  const [name, setName] = useState(routine?.name || '')
  const [items, setItems] = useState(() => (routine?.exercises || []).filter(({ exercise }) => getName(exercise)))
  const [picking, setPicking] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const body = { name, exercises: items }
    if (await run(() => (routine ? api.put(`/routines/${routine._id}`, body) : api.post('/routines', body)))) onSaved()
  }

  return (
    <>
      <PageHeader title={routine ? 'Edit routine' : 'New routine'} />
      <form onSubmit={submit} className="card p-5 md:p-6 max-w-2xl space-y-5">
        <Field label="Name" id="name"><input id="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Push day" className="input" /></Field>
        <ul className="divide-y divide-line">
          {items.map(({ exercise, sets }) => (
            <li key={exercise} className="flex items-center gap-3 py-2.5">
              <span className="flex-1 min-w-0 font-semibold break-words">{getName(exercise)}</span>
              <select aria-label={`Sets of ${getName(exercise)}`} value={sets} onChange={(e) => setItems(items.map((item) => (item.exercise === exercise ? { ...item, sets: Number(e.target.value) } : item)))} className="input !w-28">
                {Array.from({ length: 10 }, (_, index) => <option key={index} value={index + 1}>{plural(index + 1, 'set')}</option>)}
              </select>
              <button type="button" aria-label={`Remove ${getName(exercise)}`} onClick={() => setItems(items.filter((item) => item.exercise !== exercise))} className="icon-btn"><Trash2 className="w-5 h-5" /></button>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setPicking(true)} className="btn w-full border-dashed"><Plus className="w-5 h-5" />Add exercise</button>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="btn">Cancel</button>
          <button type="submit" disabled={busy || items.length === 0} className="btn btn-main">Save routine</button>
        </div>
      </form>
      {picking && <ExercisePicker exercises={exercises} chosen={items.map(({ exercise }) => exercise)} onPick={(exercise) => { setItems([...items, { exercise, sets: 3 }]); setPicking(false) }} onClose={() => setPicking(false)} />}
    </>
  )
}

const Routines = () => {
  const { exercises } = useOutletContext()
  const { data, error, reload } = useLoad('/routines')
  const { busy, run } = useAction()
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  if (!data) return <Loading error={error} onRetry={reload} />
  if (editing) return <RoutineForm routine={editing === 'new' ? null : editing} onSaved={() => { setEditing(null); reload() }} onCancel={() => setEditing(null)} />

  const remove = async () => {
    await run(() => api.delete(`/routines/${deleting._id}`))
    setDeleting(null)
    reload()
  }

  return (
    <>
      <PageHeader title="Routines" text="Workouts you repeat, ready to start"><button type="button" onClick={() => setEditing('new')} className="btn btn-main">New routine</button></PageHeader>
      {data.routines.length === 0 && <Empty title="No routines yet" text="Save the exercises you do together, then start them in one tap." />}
      <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.routines.map((routine) => (
          <li key={routine._id} className="card p-5 flex flex-col">
            <h2 className="text-2xl break-words">{routine.name}</h2>
            <ul className="mt-2 mb-5 text-muted">
              {routine.exercises.map(({ exercise, sets }) => {
                const found = exercises.find(({ id }) => id === exercise)
                return found && <li key={exercise}>{found.name}, {plural(sets, 'set')}</li>
              })}
            </ul>
            <div className="mt-auto flex gap-2">
              <button type="button" onClick={() => setEditing(routine)} className="btn">Edit</button>
              <button type="button" onClick={() => setDeleting(routine)} className="btn btn-danger">Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {deleting && <ConfirmDialog title={`Delete ${deleting.name}?`} text="Workouts you've already logged stay in your history." action="Delete" busy={busy} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  )
}

export default Routines
