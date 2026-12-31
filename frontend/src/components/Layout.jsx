import { NavLink, Outlet } from 'react-router-dom'
import { ChartNoAxesColumn, Dumbbell, History, ListChecks, LogOut, Plus, Settings } from 'lucide-react'
import { useAuth } from '../utils/auth'
import { useLoad } from '../utils/useLoad'
import ThemeToggle from './ThemeToggle'
import { Loading } from './ui'

const LINKS = [
  { to: '/', label: 'Dashboard', icon: ChartNoAxesColumn },
  { to: '/exercises', label: 'Exercises', icon: Dumbbell },
  { to: '/log', label: 'Log', icon: Plus, isMain: true },
  { to: '/routines', label: 'Routines', icon: ListChecks },
  { to: '/history', label: 'History', icon: History },
]

const Layout = () => {
  const { user, logout } = useAuth()
  const { data, error, reload } = useLoad('/exercises')

  return (
    <div className="min-h-dvh pb-28 md:pb-10">
      <header className="sticky top-0 z-20 bg-card border-b border-line">
        <div className="max-w-6xl mx-auto h-16 px-4 md:px-6 flex items-center">
          <NavLink to="/" className="flex items-center gap-2 mr-6 font-display text-2xl font-semibold"><img src="/icon.svg" alt="" className="w-8 h-8" />FitTrack</NavLink>
          <nav aria-label="Main" className="hidden md:flex gap-1">
            {LINKS.map(({ to, label, isMain }) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `px-3 py-2 rounded-md font-semibold ${isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'}`}>{isMain ? 'Log workout' : label}</NavLink>
            ))}
          </nav>
          <div className="ml-auto flex">
            <ThemeToggle />
            <NavLink to="/settings" aria-label="Settings" className={({ isActive }) => `icon-btn ${isActive ? '!text-accent' : ''}`}><Settings className="w-5 h-5" /></NavLink>
            <button type="button" onClick={logout} aria-label="Log out" className="icon-btn"><LogOut className="w-5 h-5" /></button>
          </div>
        </div>
      </header>

      {user.isDemo && <p className="bg-accent-soft text-center text-sm py-2 px-4">This is a private demo with sample data. It's deleted after a day.</p>}

      <main className="max-w-6xl mx-auto px-4 md:px-6 py-6 md:py-8">
        {data ? <Outlet context={{ exercises: data.exercises, reloadExercises: reload }} /> : <Loading error={error} onRetry={reload} />}
      </main>

      <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-20 grid grid-cols-5 bg-card border-t border-line pb-[env(safe-area-inset-bottom)]">
        {LINKS.map(({ to, label, icon: Icon, isMain }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `py-2 flex flex-col items-center gap-0.5 text-xs font-semibold ${isActive || isMain ? 'text-accent' : 'text-muted'}`}>
            <span className={`grid place-items-center h-7 ${isMain ? 'w-12 rounded-full bg-accent text-on-accent' : ''}`}><Icon className="w-5 h-5" /></span>{label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export default Layout
