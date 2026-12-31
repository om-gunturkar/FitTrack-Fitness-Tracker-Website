import { useState } from 'react'
import { toast } from 'react-toastify'
import { ConfirmDialog, Field, PageHeader } from '../components/ui'
import api from '../utils/api'
import { useAuth } from '../utils/auth'
import { exportCsv } from '../utils/exportCsv'
import { plural } from '../utils/format'
import { useAction } from '../utils/useAction'

const HEADER = ['Date', 'Workout', 'Exercise', 'Muscle', 'Set', 'Weight (kg)', 'Reps']

const SettingsPage = () => {
  const { user, setUser, logout } = useAuth()
  const { busy, run } = useAction()
  const [profile, setProfile] = useState({ name: user.name, weeklyGoal: user.weeklyGoal })
  const [passwords, setPasswords] = useState({ current: '', next: '' })
  const [deleting, setDeleting] = useState(false)
  const [password, setPassword] = useState('')

  const saveProfile = async (e) => {
    e.preventDefault()
    const data = await run(() => api.put('/auth/me', profile))
    if (!data) return
    setUser(data.user)
    toast.success('Saved')
  }

  const changePassword = async (e) => {
    e.preventDefault()
    const data = await run(() => api.put('/auth/password', passwords))
    if (!data) return
    localStorage.setItem('token', data.token)
    setPasswords({ current: '', next: '' })
    toast.success('Password changed. Other devices are logged out.')
  }

  const download = async () => {
    const data = await run(() => api.get('/workouts/export'))
    if (!data) return
    const rows = data.workouts.flatMap(({ date, name, entries }) =>
      entries.flatMap((entry) => entry.sets.map(({ weight, reps }, index) => [date, name, entry.name, entry.muscle, index + 1, weight, reps]))
    )
    if (rows.length === 0) return toast.info('Log a workout first')
    exportCsv('fittrack-workouts.csv', HEADER, rows)
  }

  const deleteAccount = async () => {
    const data = await run(() => api.delete('/auth/me', { data: { password } }))
    if (data) return logout()
    setPassword('')
  }

  return (
    <>
      <PageHeader title="Settings" text={user.isDemo ? undefined : user.email} />
      <div className="grid md:grid-cols-2 gap-5 items-start">
        <form onSubmit={saveProfile} className="card p-5 space-y-4">
          <h2 className="text-2xl">Profile</h2>
          <Field label="Name" id="name"><input id="name" required maxLength={60} value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input" /></Field>
          <Field label="Weekly goal" id="goal" hint="Pick one you can keep up. Your streak counts the weeks you reach it.">
            <select id="goal" value={profile.weeklyGoal} onChange={(e) => setProfile({ ...profile, weeklyGoal: Number(e.target.value) })} className="input">
              {[1, 2, 3, 4, 5, 6, 7].map((goal) => <option key={goal} value={goal}>{plural(goal, 'workout')}</option>)}
            </select>
          </Field>
          <button type="submit" disabled={busy} className="btn btn-main">Save</button>
        </form>

        {!user.isDemo && (
          <form onSubmit={changePassword} className="card p-5 space-y-4">
            <h2 className="text-2xl">Change password</h2>
            <Field label="Current password" id="current"><input id="current" type="password" required autoComplete="current-password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} className="input" /></Field>
            <Field label="New password" id="next" hint="At least 8 characters"><input id="next" type="password" required minLength={8} autoComplete="new-password" value={passwords.next} onChange={(e) => setPasswords({ ...passwords, next: e.target.value })} className="input" /></Field>
            <button type="submit" disabled={busy} className="btn btn-main">Change password</button>
          </form>
        )}

        <section className="card p-5">
          <h2 className="text-2xl">Your data</h2>
          <p className="text-muted mt-1 mb-4">Download every set as a CSV file for Excel, Google Sheets or Power BI.</p>
          <button type="button" disabled={busy} onClick={download} className="btn">Export CSV</button>
        </section>

        {!user.isDemo && (
          <section className="card p-5">
            <h2 className="text-2xl">Delete account</h2>
            <p className="text-muted mt-1 mb-4">Removes your account, workouts and routines for good.</p>
            <button type="button" onClick={() => setDeleting(true)} className="btn btn-danger">Delete account</button>
          </section>
        )}
      </div>
      {deleting && (
        <ConfirmDialog title="Delete your account?" text="Everything you've logged will be deleted. This can't be undone." action="Delete account" busy={busy} onConfirm={deleteAccount} onClose={() => setDeleting(false)}>
          <Field label="Your password" id="delete-password"><input id="delete-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" /></Field>
        </ConfirmDialog>
      )}
    </>
  )
}

export default SettingsPage
