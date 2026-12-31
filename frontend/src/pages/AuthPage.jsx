import { useState } from 'react'
import { Link } from 'react-router-dom'
import Barbell from '../components/Barbell'
import ThemeToggle from '../components/ThemeToggle'
import { Field } from '../components/ui'
import api from '../utils/api'
import { useAuth } from '../utils/auth'
import { getToday } from '../utils/format'
import { useAction } from '../utils/useAction'

const AuthPage = ({ isSignup = false }) => {
  const { startSession } = useAuth()
  const { busy, run } = useAction()
  const [form, setForm] = useState({ name: '', email: '', password: '' })

  const bind = (name) => ({ id: name, name, required: true, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), className: 'input' })

  const start = async (path, body) => {
    const data = await run(() => api.post(path, body))
    if (data) startSession(data)
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-2">
      <aside className="hidden lg:flex flex-col justify-center gap-8 p-14 border-r border-line bg-card">
        <h2 className="text-6xl max-w-md">Know what to lift next.</h2>
        <Barbell weight={102.5} />
        <p className="text-lg text-muted max-w-sm">Log your sets and FitTrack suggests the next weight, spots what's stuck and shows how far you've come.</p>
      </aside>

      <main className="relative flex items-center justify-center px-4 py-16">
        <div className="absolute top-3 right-3"><ThemeToggle /></div>
        <div className="w-full max-w-sm">
          <img src="/icon.svg" alt="" className="w-11 h-11 mb-4" />
          <h1 className="text-4xl mb-5">{isSignup ? 'Create your account' : 'Log in to FitTrack'}</h1>
          <form onSubmit={(e) => { e.preventDefault(); start(isSignup ? '/auth/register' : '/auth/login', form) }} className="space-y-4">
            {isSignup && <Field label="Name" id="name"><input {...bind('name')} autoComplete="name" /></Field>}
            <Field label="Email" id="email"><input {...bind('email')} type="email" autoComplete="email" /></Field>
            <Field label="Password" id="password" hint={isSignup ? 'At least 8 characters' : undefined}>
              <input {...bind('password')} type="password" minLength={isSignup ? 8 : undefined} autoComplete={isSignup ? 'new-password' : 'current-password'} />
            </Field>
            <button type="submit" disabled={busy} className="btn btn-main w-full">{busy ? 'Please wait...' : isSignup ? 'Create account' : 'Log in'}</button>
          </form>
          <button type="button" disabled={busy} onClick={() => start('/auth/demo', { today: getToday() })} className="btn w-full mt-3">Try the demo</button>
          <p className="text-muted text-center mt-5">
            {isSignup ? 'Already have an account? ' : 'New here? '}
            <Link to={isSignup ? '/login' : '/signup'} className="font-semibold text-accent underline underline-offset-4">{isSignup ? 'Log in' : 'Create an account'}</Link>
          </p>
        </div>
      </main>
    </div>
  )
}

export default AuthPage
