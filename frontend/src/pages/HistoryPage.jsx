import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog, Empty, Loading, PageHeader } from '../components/ui'
import api from '../utils/api'
import { formatDate, formatNumber, formatSet } from '../utils/format'
import { useAction } from '../utils/useAction'
import { useLoad } from '../utils/useLoad'

const HistoryPage = () => {
  const [page, setPage] = useState(1)
  const { data, error, reload } = useLoad(`/workouts?page=${page}`)
  const { busy, run } = useAction()
  const [deleting, setDeleting] = useState(null)

  if (!data) return <Loading error={error} onRetry={reload} />

  const remove = async () => {
    await run(() => api.delete(`/workouts/${deleting._id}`))
    setDeleting(null)
    reload()
  }
  const turnPage = (next) => {
    setPage(next)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <PageHeader title="History" />
      {data.workouts.length === 0 && page === 1 && <Empty title="No workouts yet" text="Everything you log appears here."><Link to="/log" className="btn btn-main">Log workout</Link></Empty>}
      <ul className="space-y-3">
        {data.workouts.map((workout) => (
          <li key={workout._id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-2xl break-words">{workout.name}</h2>
                <p className="text-muted">{formatDate(workout.date, 'EEE d MMM yyyy')}, {workout.minutes} min, {formatNumber(workout.volume)} kg lifted</p>
              </div>
              <div className="flex gap-2">
                <Link to={`/workouts/${workout._id}/edit`} className="btn">Edit</Link>
                <button type="button" onClick={() => setDeleting(workout)} className="btn btn-danger">Delete</button>
              </div>
            </div>
            <dl className="mt-4 grid sm:grid-cols-2 gap-x-8 gap-y-3">
              {workout.entries.map(({ exercise, name, sets }) => (
                <div key={exercise}><dt className="font-semibold">{name}</dt><dd className="text-muted">{sets.map(formatSet).join(', ')}</dd></div>
              ))}
            </dl>
            {workout.notes && <p className="mt-4 pt-4 border-t border-line break-words">{workout.notes}</p>}
          </li>
        ))}
      </ul>
      {(page > 1 || data.hasMore) && (
        <div className="flex justify-between mt-5">
          <button type="button" disabled={page === 1} onClick={() => turnPage(page - 1)} className="btn">Newer</button>
          <button type="button" disabled={!data.hasMore} onClick={() => turnPage(page + 1)} className="btn">Older</button>
        </div>
      )}
      {deleting && <ConfirmDialog title={`Delete ${deleting.name}?`} text={`This removes the workout from ${formatDate(deleting.date)} and updates your charts. It can't be undone.`} action="Delete" busy={busy} onConfirm={remove} onClose={() => setDeleting(null)} />}
    </>
  )
}

export default HistoryPage
