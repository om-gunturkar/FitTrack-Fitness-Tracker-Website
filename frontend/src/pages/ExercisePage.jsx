import { useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import Barbell from '../components/Barbell'
import { LinePlot } from '../components/charts'
import { ConfirmDialog, Empty, Loading, PageHeader } from '../components/ui'
import api from '../utils/api'
import { formatDate, formatNumber, formatSet, getToday } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const ExercisePage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { reloadExercises } = useOutletContext()
  const { data, error, reload } = useLoad(`/exercises/${id}?today=${getToday()}`)
  const { busy, run } = useAction()
  const [deleting, setDeleting] = useState(false)

  if (!data) return <Loading error={error} onRetry={reload} />

  const { exercise, progress, last, next } = data
  const usesWeight = progress.some(({ oneRepMax }) => oneRepMax > 0)
  const measure = usesWeight ? 'oneRepMax' : 'topReps'
  const formatValue = (value) => (usesWeight ? `${formatNumber(value)} kg` : `${value} reps`)
  const best = progress.reduce((top, day) => (!top || day[measure] > top[measure] ? day : top), null)

  const remove = async () => {
    if (!(await run(() => api.delete(`/exercises/${id}`)))) return setDeleting(false)
    await reloadExercises()
    navigate('/exercises')
  }

  return (
    <>
      <p className="mb-2"><Link to="/exercises" className="text-accent font-semibold underline underline-offset-4">All exercises</Link></p>
      <PageHeader title={exercise.name} text={`${exercise.muscle}, ${exercise.equipment.toLowerCase()}`}>
        {exercise.isCustom && <button type="button" onClick={() => setDeleting(true)} className="btn btn-danger">Delete</button>}
      </PageHeader>

      {!last ? (
        <Empty title="Not logged yet" text="Do this exercise once to get a chart and a suggestion for next time."><Link to="/log" className="btn btn-main">Log workout</Link></Empty>
      ) : (
        <div className="grid lg:grid-cols-[2fr_1fr] gap-5 items-start">
          <LinePlot
            title={usesWeight ? 'Estimated one-rep max' : 'Most reps in a set'}
            summary={`Best: ${formatValue(best[measure])} on ${formatDate(best.date, 'd MMM yyyy')}`}
            data={progress}
            x="date"
            y={measure}
            formatX={(date) => formatDate(date, 'd MMM')}
            describe={(date) => formatDate(date, 'd MMM yyyy')}
            formatValue={formatValue}
          />
          <section className="card p-5">
            <h2 className="text-2xl">Next time, try</h2>
            <p className="font-display text-5xl font-semibold text-accent mt-2">{formatSet(next)}</p>
            <p className="text-muted mt-2">{next.reason}.</p>
            {exercise.equipment === 'Barbell' && <div className="mt-4"><Barbell weight={next.weight} /></div>}
            <p className="mt-4 pt-4 border-t border-line"><span className="font-semibold">Last time, {formatDate(last.date)}:</span> {last.sets.map(formatSet).join(', ')}</p>
          </section>
        </div>
      )}
      {usesWeight && <p className="mt-5 text-sm text-muted max-w-2xl">The one-rep max is an estimate from your weights and reps, using the Epley formula. You don't need to test it for real.</p>}
      {deleting && <ConfirmDialog title={`Delete ${exercise.name}?`} text="It leaves your exercise list, but past workouts keep it." action="Delete" busy={busy} onConfirm={remove} onClose={() => setDeleting(false)} />}
    </>
  )
}

export default ExercisePage
