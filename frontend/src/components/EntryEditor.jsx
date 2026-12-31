import { useEffect, useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import api from '../utils/api'
import { formatDate, formatSet, getToday } from '../utils/format'
import { parseSet } from '../utils/draft'
import Barbell from './Barbell'

const EntryEditor = ({ entry, exercise, useSuggestion, onChange, onRemove, onSetDone }) => {
  const [hint, setHint] = useState(null)
  const { sets } = entry

  useEffect(() => {
    if (!useSuggestion) return
    let ignore = false
    api
      .get(`/exercises/${entry.exercise}/next`, { params: { today: getToday() } })
      .then(({ data }) => {
        if (ignore) return
        setHint(data)
        if (!data.next) return
        onChange((current) => ({
          ...current,
          sets: current.sets.map((set) => (set.weight === '' && set.reps === '' ? { ...set, weight: String(data.next.weight), reps: String(data.next.reps) } : set)),
        }))
      })
      .catch(() => {})
    return () => { ignore = true }
  }, [entry.exercise, useSuggestion])

  const update = (index, change) => onChange((current) => ({ ...current, sets: current.sets.map((set, i) => (i === index ? { ...set, ...change } : set)) }))

  const addSet = () => {
    const last = sets.at(-1)
    onChange((current) => ({ ...current, sets: [...current.sets, { weight: last?.weight ?? '', reps: last?.reps ?? '', done: false }] }))
  }

  const toggle = (index) => {
    const set = sets[index]
    if (!set.done && !parseSet(set, exercise.equipment)) return
    update(index, { done: !set.done })
    if (!set.done) onSetDone()
  }

  const nextSet = sets.find(({ done }) => !done) || sets.at(-1)
  const isBodyweight = exercise.equipment === 'Bodyweight'

  return (
    <section aria-label={exercise.name} className="card p-4 sm:p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl break-words">{exercise.name}</h2>
          {hint?.last && <p className="text-sm text-muted">Last time, {formatDate(hint.last.date)}: {hint.last.sets.map(formatSet).join(', ')}</p>}
          {hint?.next && <p className="mt-1 font-semibold text-accent">Try {formatSet(hint.next)}. <span className="font-normal text-muted">{hint.next.reason}.</span></p>}
        </div>
        <button type="button" onClick={onRemove} aria-label={`Remove ${exercise.name}`} className="icon-btn -mt-1 -mr-2"><Trash2 className="w-5 h-5" /></button>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,26rem)_1fr] gap-x-8 gap-y-4 items-center mt-4">
        <div>
          <div className="grid grid-cols-[2rem_1fr_1fr_2.75rem_1.75rem] gap-2 text-sm text-muted mb-1">
            <span>Set</span><span>{isBodyweight ? 'Added kg' : 'kg'}</span><span>Reps</span><span>Done</span>
          </div>
          <ol className="space-y-2">
            {sets.map((set, index) => (
              <li key={index} className="grid grid-cols-[2rem_1fr_1fr_2.75rem_1.75rem] gap-2 items-center">
                <span className="font-display text-xl">{index + 1}</span>
                <input inputMode="decimal" aria-label={`Set ${index + 1} weight`} value={set.weight} placeholder={isBodyweight ? '0' : ''} onChange={(e) => update(index, { weight: e.target.value, done: false })} className="input" />
                <input inputMode="numeric" aria-label={`Set ${index + 1} reps`} value={set.reps} onChange={(e) => update(index, { reps: e.target.value, done: false })} className="input" />
                <button type="button" aria-pressed={set.done} aria-label={`Set ${index + 1} done`} onClick={() => toggle(index)} className={`w-11 h-11 grid place-items-center rounded-md border ${set.done ? 'bg-accent border-accent text-on-accent' : 'border-control hover:bg-soft'}`}><Check className="w-5 h-5" /></button>
                <button type="button" disabled={sets.length === 1} aria-label={`Remove set ${index + 1}`} onClick={() => onChange((current) => ({ ...current, sets: current.sets.filter((_, i) => i !== index) }))} className="h-11 grid place-items-center text-muted hover:text-danger disabled:invisible"><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}
          </ol>
          {sets.length < 20 && <button type="button" onClick={addSet} className="btn mt-3"><Plus className="w-4 h-4" />Add set</button>}
        </div>
        {exercise.equipment === 'Barbell' && <Barbell weight={Number(String(nextSet.weight).replace(',', '.'))} />}
      </div>
    </section>
  )
}

export default EntryEditor
