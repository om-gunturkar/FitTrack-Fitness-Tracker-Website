import { useEffect, useRef } from 'react'

export const PageHeader = ({ title, text, children }) => (
  <header className="flex flex-wrap items-end justify-between gap-3 mb-6">
    <div className="min-w-0">
      <h1 className="text-4xl break-words">{title}</h1>
      {text && <p className="text-muted mt-1">{text}</p>}
    </div>
    {children}
  </header>
)

export const Empty = ({ title, text, children }) => (
  <div className="card p-10 text-center">
    <p className="text-lg font-semibold">{title}</p>
    <p className="text-muted mt-1">{text}</p>
    {children && <div className="mt-5">{children}</div>}
  </div>
)

export const Loading = ({ error, onRetry }) =>
  error ? (
    <div role="alert" className="card p-8 text-center">
      <p className="text-danger">{error}</p>
      <button type="button" className="btn mt-4" onClick={onRetry}>Try again</button>
    </div>
  ) : (
    <p role="status" className="p-10 text-center text-muted">Loading...</p>
  )

export const Field = ({ label, id, hint, children }) => (
  <div className="min-w-0">
    <label htmlFor={id} className="block font-semibold mb-1.5">{label}</label>
    {children}
    {hint && <p className="text-sm text-muted mt-1.5">{hint}</p>}
  </div>
)

export const Dialog = ({ title, onClose, children }) => {
  const ref = useRef(null)

  useEffect(() => {
    ref.current.showModal()
  }, [])

  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-lg bg-card text-ink p-6 backdrop:bg-black/60">
      <h2 className="text-2xl mb-4">{title}</h2>
      {children}
    </dialog>
  )
}

export const ConfirmDialog = ({ title, text, action, busy, onConfirm, onClose, children }) => (
  <Dialog title={title} onClose={onClose}>
    <form onSubmit={(e) => { e.preventDefault(); onConfirm() }}>
      <p className="text-muted">{text}</p>
      {children && <div className="mt-4">{children}</div>}
      <div className="flex justify-end gap-3 mt-6">
        <button type="button" onClick={onClose} className="btn">Cancel</button>
        <button type="submit" disabled={busy} className="btn btn-danger">{action}</button>
      </div>
    </form>
  </Dialog>
)
