import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import Layout from './components/Layout'
import { Loading } from './components/ui'
import AuthPage from './pages/AuthPage'
import Exercises from './pages/Exercises'
import HistoryPage from './pages/HistoryPage'
import LogWorkout, { EditWorkout } from './pages/LogWorkout'
import RoutinesPage from './pages/Routines'
import SettingsPage from './pages/SettingsPage'
import { AuthProvider, useAuth } from './utils/auth'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const ExercisePage = lazy(() => import('./pages/ExercisePage'))

const Pages = () => {
  const { user, loading, error, refreshUser } = useAuth()

  if (loading || error) return <Loading error={error} onRetry={refreshUser} />
  if (!user) {
    return (
      <Routes>
        <Route path="/signup" element={<AuthPage key="signup" isSignup />} />
        <Route path="/login" element={<AuthPage key="login" />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/log" element={<LogWorkout />} />
          <Route path="/workouts/:id/edit" element={<EditWorkout />} />
          <Route path="/exercises" element={<Exercises />} />
          <Route path="/exercises/:id" element={<ExercisePage />} />
          <Route path="/routines" element={<RoutinesPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}

const App = () => (
  <AuthProvider>
    <Pages />
    <ToastContainer position="top-center" autoClose={3000} hideProgressBar />
  </AuthProvider>
)

export default App
