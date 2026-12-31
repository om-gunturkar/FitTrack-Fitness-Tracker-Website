import { addDays, format, parseISO } from 'date-fns'
import { formatDate, getToday, plural } from '../utils/format'

const ActivityCalendar = ({ start, weeks, days }) => {
  const trained = new Set(days)
  const today = getToday()
  const cells = Array.from({ length: weeks * 7 }, (_, index) => format(addDays(parseISO(start), index), 'yyyy-MM-dd'))

  return (
    <section className="card p-5">
      <h2 className="text-2xl">Training days</h2>
      <p className="text-muted">{plural(days.length, 'day')} in the last 6 months</p>
      <div role="img" aria-label={`Calendar of ${plural(days.length, 'training day')} in the last 6 months`} className="grid grid-rows-7 grid-flow-col gap-[3px] mt-4" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {cells.map((day) => (
          <span
            key={day}
            title={day <= today ? `${formatDate(day)}${trained.has(day) ? ': trained' : ''}` : undefined}
            className={`aspect-square rounded-[2px] ${day > today ? '' : trained.has(day) ? 'bg-accent' : 'bg-soft'} ${day === today ? 'ring-2 ring-control' : ''}`}
          />
        ))}
      </div>
      <div className="flex justify-between text-sm text-muted mt-2">
        <span>{formatDate(start, 'd MMM')}</span><span>Today</span>
      </div>
    </section>
  )
}

export default ActivityCalendar
