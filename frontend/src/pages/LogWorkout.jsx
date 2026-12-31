import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import EntryEditor from '../components/EntryEditor'
import ExercisePicker from '../components/ExercisePicker'
import RestTimer from '../components/RestTimer'
import { ConfirmDialog, Dialog, Field, Loading, PageHeader } from '../components/ui'
import api from '../utils/api'
import { useAuth } from '../utils/auth'
import { clearDraft, emptySets, loadDraft, parseSet, saveDraft } from '../utils/draft'
import { formatNumber, getToday, plural } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const REST_SECONDS = 90

const newDraft = (name, exercises = []) => ({
  name,
  startedAt: Date.now(),
  date: getToday(),
  minutes: '',
  notes: '',
  entries: exercises.map(({ exercise, sets }) => ({ exercise, sets: emptySets(sets) })),
})

const fromWorkout = ({ name, date, minutes, notes, entries }) => ({
  name, date, notes,
  minutes: String(minutes),
  entries: entries.map((entry) => ({ exercise: entry.exercise, info: entry, sets: entry.sets.map(({ weight, reps }) => ({ weight: String(weight), reps: String(reps), done: true })) })),
})

const StartScreen = ({ onStart }) => {
  const { data, error, reload } = useLoad('/routines')
  const { exercises } = useOutletContext()

  if (!data) return <Loading error={error} onRetry={reload} />

  const getName = (id) => exercises.find((exercise) => exercise.id === id)?.name
  return (
    <>
      <PageHeader title="Log workout" text="Start from a routine, or build one as you go" />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <button type="button" onClick={() => onStart(newDraft('Workout'))} className="card p-5 text-left hover:border-accent">
          <span className="block font-display text-2xl font-semibold">Empty workout</span>
          <span className="text-muted">Add exercises one at a time</span>
        </button>
        {data.routines.map((routine) => {
          const known = routine.exercises.filter(({ exercise }) => getName(exercise))
          return (
            <button key={routine._id} type="button" onClick={() => onStart(newDraft(routine.name, known))} className="card p-5 text-left hover:border-accent">
              <span className="block font-display text-2xl font-semibold break-words">{routine.name}</span>
              <span className="text-muted">{known.map(({ exercise }) => getName(exercise)).join(', ')}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-5 text-muted">Doing the same workout often? <Link to="/routines" className="text-accent font-semibold underline underline-offset-4">Save it as a routine</Link>.</p>
    </>
  )
}

const FinishDialog = ({ draft, busy, onSave, onClose }) => {
  const elapsed = draft.startedAt && draft.date === getToday() ? Math.round((Date.now() - draft.startedAt) / 60000) : 0
  const [form, setForm] = useState({
    name: draft.name,
    date: draft.date,
    minutes: draft.minutes || String(Math.min(Math.max(elapsed, 1), 600)),
    notes: draft.notes,
  })
  const bind = (name) => ({ id: name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), className: 'input' })

  return (
    <Dialog title="Finish workout" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(form) }} className="space-y-4">
        <Field label="Name" id="name"><input {...bind('name')} required maxLength={60} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date" id="date"><input {...bind('date')} type="date" required max={getToday()} /></Field>
          <Field label="Minutes" id="minutes"><input {...bind('minutes')} type="number" required min="1" max="600" /></Field>
        </div>
        <Field label="Notes (optional)" id="notes"><textarea {...bind('notes')} rows="2" maxLength={500} /></Field>
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn">Go back</button>
          <button type="submit" disabled={busy} className="btn btn-main">{busy ? 'Saving...' : 'Save workout'}</button>
        </div>
      </form>
    </Dialog>
  )
}

const Editor = ({ initial, workoutId, onDiscard }) => {
  const { user } = useAuth()
  const { exercises } = useOutletContext()
  const navigate = useNavigate()
  const { busy, run } = useAction()
  const [draft, setDraft] = useState(initial)
  const [dialog, setDialog] = useState(null)
  const [restEndsAt, setRestEndsAt] = useState(null)

  useEffect(() => {
    if (!workoutId) saveDraft(user._id, draft)
  }, [draft, user._id, workoutId])

  const changeEntry = useCallback((id, change) => {
    setDraft((prev) => ({ ...prev, entries: prev.entries.map((entry) => (entry.exercise === id ? change(entry) : entry)) }))
  }, [])

  const getInfo = (entry) => exercises.find(({ id }) => id === entry.exercise) || entry.info
  const entries = draft.entries.filter(getInfo)
  const doneSets = entries.flatMap((entry) => entry.sets.filter(({ done }) => done))
  const volume = doneSets.reduce((sum, { weight, reps }) => sum + (Number(String(weight).replace(',', '.')) || 0) * Number(reps), 0)

  const addExercise = (id) => {
    setDraft((prev) => ({ ...prev, entries: [...prev.entries, { exercise: id, sets: emptySets(3) }] }))
    setDialog(null)
  }

  const save = async (form) => {
    const body = {
      ...form,
      minutes: Number(form.minutes),
      entries: entries
        .map((entry) => ({ exercise: entry.exercise, sets: entry.sets.filter(({ done }) => done).map((set) => parseSet(set, getInfo(entry).equipment)) }))
        .filter(({ sets }) => sets.length),
    }
    const data = await run(() => (workoutId ? api.put(`/workouts/${workoutId}`, body) : api.post('/workouts', body)))
    if (!data) return
    if (!workoutId) clearDraft(user._id)
    toast.success('Workout saved')
    data.records.forEach(({ name, oneRepMax }) => toast.info(`New best on ${name}: ${formatNumber(oneRepMax)} kg estimated max`, { autoClose: 6000 }))
    navigate(workoutId ? '/history' : '/')
  }

  return (
    <>
      <PageHeader title={draft.name || 'Workout'} text={`${plural(doneSets.length, 'set')} done, ${formatNumber(volume)} kg lifted`}>
        <div className="flex gap-3">
          <button type="button" onClick={() => (workoutId ? navigate('/history') : setDialog('discard'))} className="btn">{workoutId ? 'Cancel' : 'Discard'}</button>
          <button type="button" disabled={doneSets.length === 0} onClick={() => setDialog('finish')} className="btn btn-main">Finish</button>
        </div>
      </PageHeader>

      <div className="space-y-4">
        {entries.map((entry) => (
          <EntryEditor
            key={entry.exercise}
            entry={entry}
            exercise={getInfo(entry)}
            useSuggestion={!workoutId}
            onChange={(change) => changeEntry(entry.exercise, change)}
            onRemove={() => setDraft((prev) => ({ ...prev, entries: prev.entries.filter(({ exercise }) => exercise !== entry.exercise) }))}
            onSetDone={() => !workoutId && setRestEndsAt(Date.now() + REST_SECONDS * 1000)}
          />
        ))}
        {entries.length < 20 && <button type="button" onClick={() => setDialog('add')} className="btn w-full !min-h-14 border-dashed"><Plus className="w-5 h-5" />Add exercise</button>}
        {entries.length > 0 && <p className="text-sm text-muted">Tick a set when you finish it. Only ticked sets are saved. Suggestions are a guide, so go lighter if something hurts or your form slips.</p>}
      </div>

      {restEndsAt && <RestTimer endsAt={restEndsAt} onExtend={() => setRestEndsAt((time) => time + 30000)} onStop={() => setRestEndsAt(null)} />}
      {dialog === 'add' && <ExercisePicker exercises={exercises} chosen={entries.map(({ exercise }) => exercise)} onPick={addExercise} onClose={() => setDialog(null)} />}
      {dialog === 'finish' && <FinishDialog draft={draft} busy={busy} onSave={save} onClose={() => setDialog(null)} />}
      {dialog === 'discard' && <ConfirmDialog title="Discard this workout?" text="The sets you've entered will be lost." action="Discard" onConfirm={onDiscard} onClose={() => setDialog(null)} />}
    </>
  )
}

export const EditWorkout = () => {
  const { id } = useParams()
  const { data, error, reload } = useLoad(`/workouts/${id}`)
  if (!data) return <Loading error={error} onRetry={reload} />
  return <Editor initial={fromWorkout(data.workout)} workoutId={id} />
}

const LogWorkout = () => {
  const { user } = useAuth()
  const [draft, setDraft] = useState(() => loadDraft(user._id))

  const discard = () => {
    clearDraft(user._id)
    setDraft(null)
  }

  return draft ? <Editor initial={draft} onDiscard={discard} /> : <StartScreen onStart={setDraft} />
}

export default LogWorkout
