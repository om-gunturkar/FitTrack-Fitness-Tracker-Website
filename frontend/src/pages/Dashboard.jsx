import { Link } from 'react-router-dom'
import { Equal, Scale, Timer, TrendingUp } from 'lucide-react'
import ActivityCalendar from '../components/ActivityCalendar'
import { BarPlot } from '../components/charts'
import { Empty, Loading, PageHeader } from '../components/ui'
import { useAuth } from '../utils/auth'
import { formatDate, formatNumber, getToday, plural } from '../utils/format'
import { useLoad } from '../utils/useLoad'

const INSIGHT_ICONS = { up: [TrendingUp, 'text-good'], flat: [Equal, 'text-warn'], gap: [Timer, 'text-warn'], balance: [Scale, 'text-warn'] }

const compareVolume = (now, before) => {
  if (!before) return 'Nothing logged last week to compare with'
  const left = before - now
  return left > 0 ? `${formatNumber(left)} kg behind last week's total` : `${formatNumber(-left)} kg ahead of last week's total`
}

const WeekSummary = ({ stats, goal }) => {
  const { thisWeek, lastWeek, streak } = stats
  const left = goal - thisWeek.workouts
  return (
    <section className="card p-5 md:p-6 grid md:grid-cols-[1.2fr_1fr_1fr] gap-6">
      <div>
        <p className="text-muted">This week</p>
        <p className="font-display text-5xl font-semibold mt-1">{thisWeek.workouts} of {goal} <span className="text-2xl">workouts</span></p>
        <div aria-hidden="true" className="flex gap-1.5 mt-3">
          {Array.from({ length: goal }, (_, index) => <span key={index} className={`h-2.5 flex-1 max-w-14 rounded-full ${index < thisWeek.workouts ? 'bg-accent' : 'bg-soft'}`} />)}
        </div>
        <p className="mt-3 text-muted">{left > 0 ? `${plural(left, 'more workout')} to reach your goal` : 'Goal reached'}</p>
      </div>
      <div>
        <p className="text-muted">Weight lifted</p>
        <p className="font-display text-3xl font-semibold mt-1">{formatNumber(thisWeek.volume)} kg</p>
        <p className="text-muted mt-1">{compareVolume(thisWeek.volume, lastWeek.volume)}</p>
      </div>
      <div>
        <p className="text-muted">Weekly goal streak</p>
        <p className="font-display text-3xl font-semibold mt-1">{plural(streak, 'week')}</p>
        <p className="text-muted mt-1">Rest days don't break it</p>
      </div>
    </section>
  )
}

const Insights = ({ insights }) => (
  <section className="card p-5">
    <h2 className="text-2xl mb-3">What your training shows</h2>
    {insights.length === 0 && <p className="text-muted">Keep logging. Trends appear after about 4 weeks.</p>}
    <ul className="space-y-4">
      {insights.map(({ type, title, text, exercise }) => {
        const [Icon, color] = INSIGHT_ICONS[type]
        return (
          <li key={title} className="flex gap-3">
            <Icon aria-hidden="true" className={`w-6 h-6 shrink-0 ${color}`} />
            <div>
              <p className="font-semibold">{exercise ? <Link to={`/exercises/${exercise}`} className="hover:underline underline-offset-4">{title}</Link> : title}</p>
              <p className="text-muted">{text}</p>
            </div>
          </li>
        )
      })}
    </ul>
  </section>
)

const Muscles = ({ muscles }) => {
  const most = Math.max(...muscles.map(({ sets }) => sets), 1)
  return (
    <section className="card p-5">
      <h2 className="text-2xl">Sets per muscle</h2>
      <p className="text-muted">Last 4 weeks</p>
      <ul className="mt-4 space-y-2.5">
        {muscles.map(({ muscle, sets }) => (
          <li key={muscle} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3">
            <span>{muscle}</span>
            <span aria-hidden="true" className="h-4"><span className="block h-full rounded-r bg-accent" style={{ width: `${(sets / most) * 100}%` }} /></span>
            <span className="text-right font-semibold tabular-nums">{sets}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

const Records = ({ records }) => (
  <section className="card p-5">
    <h2 className="text-2xl">Best lifts</h2>
    <p className="text-muted">Estimated one-rep max</p>
    <ul className="mt-3 divide-y divide-line">
      {records.map(({ exercise, name, oneRepMax, date }) => (
        <li key={exercise} className="flex items-center justify-between gap-3 py-2.5">
          <Link to={`/exercises/${exercise}`} className="min-w-0 hover:underline underline-offset-4"><span className="block font-semibold truncate">{name}</span><span className="text-sm text-muted">{formatDate(date, 'd MMM yyyy')}</span></Link>
          <span className="font-display text-2xl font-semibold whitespace-nowrap">{formatNumber(oneRepMax)} kg</span>
        </li>
      ))}
      {records.length === 0 && <li className="py-2 text-muted">Log a weighted exercise to see your best lifts.</li>}
    </ul>
  </section>
)

const Dashboard = () => {
  const { user } = useAuth()
  const { data: stats, error, reload } = useLoad(`/stats?today=${getToday()}`)

  if (!stats) return <Loading error={error} onRetry={reload} />

  if (stats.calendar.days.length === 0) {
    return (
      <>
        <PageHeader title={`Welcome, ${user.name}`} />
        <Empty title="Log your first workout" text="Your charts, records and suggestions build up from what you log.">
          <Link to="/log" className="btn btn-main">Log workout</Link>
        </Empty>
      </>
    )
  }

  const best = stats.weeks.reduce((top, week) => (week.volume > top.volume ? week : top))

  return (
    <>
      <PageHeader title={`Hi, ${user.name}`}><Link to="/log" className="btn btn-main hidden md:inline-flex">Log workout</Link></PageHeader>
      <div className="space-y-5">
        <WeekSummary stats={stats} goal={user.weeklyGoal} />
        <div className="grid lg:grid-cols-[3fr_2fr] gap-5 items-start">
          <div className="space-y-5 min-w-0">
            <BarPlot
              title="Weight lifted each week"
              summary={best.volume ? `Best week: ${formatNumber(best.volume)} kg, from ${formatDate(best.week, 'd MMM')}` : 'No weighted sets in the last 12 weeks'}
              data={stats.weeks}
              x="week"
              y="volume"
              formatX={(week) => formatDate(week, 'd MMM')}
              formatY={(value) => (value >= 1000 ? `${formatNumber(value / 1000)}k` : value)}
              describe={(week) => `Week of ${formatDate(week, 'd MMM')}`}
              formatValue={(value) => `${formatNumber(value)} kg`}
            />
            <ActivityCalendar {...stats.calendar} />
            <Records records={stats.records} />
          </div>
          <div className="space-y-5 min-w-0">
            <Insights insights={stats.insights} />
            <Muscles muscles={stats.muscles} />
          </div>
        </div>
      </div>
    </>
  )
}

export default Dashboard
