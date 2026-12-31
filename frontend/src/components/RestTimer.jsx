import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

const RestTimer = ({ endsAt, onExtend, onStop }) => {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [endsAt])

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000))

  useEffect(() => {
    if (left === 0) navigator.vibrate?.(300)
  }, [left])

  return (
    <div className="fixed z-30 bottom-20 md:bottom-6 inset-x-4 mx-auto max-w-sm flex items-center gap-2 pl-5 pr-2 py-2 rounded-lg bg-ink text-page shadow-xl">
      <p className="mr-auto" role="timer">
        {left > 0 ? <>Rest <span className="font-display text-3xl tabular-nums ml-1">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></> : <span className="text-lg font-semibold">Ready for the next set</span>}
      </p>
      {left > 0 && <button type="button" onClick={onExtend} className="h-11 px-3 font-semibold rounded-md">+30 s</button>}
      <button type="button" onClick={onStop} aria-label="Close rest timer" className="w-11 h-11 grid place-items-center rounded-md"><X className="w-5 h-5" /></button>
    </div>
  )
}

export default RestTimer
