import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Dialog, Field, PageHeader } from '../components/ui'
import api from '../utils/api'
import { useAction } from '../utils/useAction'

const MUSCLES = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core']
const EQUIPMENT = ['Barbell', 'Dumbbell', 'Machine', 'Bodyweight']

const AddDialog = ({ onAdded, onClose }) => {
  const { busy, run } = useAction()
  const [form, setForm] = useState({ name: '', muscle: 'Chest', equipment: 'Barbell' })
  const bind = (name) => ({ id: name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), className: 'input' })

  const submit = async (e) => {
    e.preventDefault()
    if (await run(() => api.post('/exercises', form))) onAdded()
  }

  return (
    <Dialog title="Add your own exercise" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" id="name"><input {...bind('name')} required minLength={2} maxLength={60} autoFocus /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Muscle" id="muscle"><select {...bind('muscle')}>{MUSCLES.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Equipment" id="equipment"><select {...bind('equipment')}>{EQUIPMENT.map((item) => <option key={item}>{item}</option>)}</select></Field>
        </div>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button type="submit" disabled={busy} className="btn btn-main">Add exercise</button>
        </div>
      </form>
    </Dialog>
  )
}

const Exercises = () => {
  const { exercises, reloadExercises } = useOutletContext()
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const query = search.trim().toLowerCase()
  const groups = MUSCLES.map((muscle) => [muscle, exercises.filter((item) => item.muscle === muscle && `${item.name} ${muscle}`.toLowerCase().includes(query))]).filter(([, items]) => items.length)

  return (
    <>
      <PageHeader title="Exercises" text="Open one to see your progress">
        <button type="button" onClick={() => setAdding(true)} className="btn">Add your own</button>
      </PageHeader>
      <input type="search" aria-label="Search exercises" placeholder="Name or muscle" value={search} onChange={(e) => setSearch(e.target.value)} className="input max-w-md mb-6" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
        {groups.map(([muscle, items]) => (
          <section key={muscle} className="card p-5">
            <h2 className="text-2xl mb-2">{muscle}</h2>
            <ul className="-mx-2">
              {items.map(({ id, name, equipment }) => (
                <li key={id}><Link to={`/exercises/${id}`} className="flex items-center justify-between gap-3 min-h-11 px-2 py-2 rounded-md hover:bg-soft"><span className="font-semibold min-w-0 break-words">{name}</span><span className="text-sm text-muted">{equipment}</span></Link></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {groups.length === 0 && <p className="text-muted">No exercise matches your search.</p>}
      {adding && <AddDialog onAdded={() => { setAdding(false); reloadExercises() }} onClose={() => setAdding(false)} />}
    </>
  )
}

export default Exercises
