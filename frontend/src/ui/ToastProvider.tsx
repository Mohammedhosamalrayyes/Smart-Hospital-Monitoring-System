import {
  faCheckCircle,
  faCircleExclamation,
  faCircleInfo,
  faTriangleExclamation,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

type ToastKind = 'success' | 'error' | 'warning' | 'information'

type ToastInput = {
  title: string
  message?: string
  kind?: ToastKind
  durationMs?: number
}

type ToastItem = ToastInput & { id: number; kind: ToastKind }

type ToastContextValue = {
  notify: (toast: ToastInput) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const toastIcons = {
  success: faCheckCircle,
  error: faCircleExclamation,
  warning: faTriangleExclamation,
  information: faCircleInfo,
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [pausedToastIds, setPausedToastIds] = useState<Set<number>>(new Set())
  const nextId = useRef(1)
  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])
  const notify = useCallback((input: ToastInput) => {
    setToasts((current) => {
      if (
        current.some(
          (toast) =>
            toast.title === input.title && toast.message === input.message,
        )
      ) {
        return current
      }
      return [
        ...current,
        { id: nextId.current++, kind: input.kind ?? 'information', ...input },
      ].slice(-4)
    })
  }, [])

  useEffect(() => {
    const timers = toasts
      .filter(
        (toast) => toast.kind !== 'error' && !pausedToastIds.has(toast.id),
      )
      .map((toast) =>
        window.setTimeout(() => dismiss(toast.id), toast.durationMs ?? 5000),
      )
    return () => timers.forEach(window.clearTimeout)
  }, [dismiss, pausedToastIds, toasts])

  const pause = useCallback((id: number) => {
    setPausedToastIds((current) => new Set(current).add(id))
  }, [])
  const resume = useCallback((id: number) => {
    setPausedToastIds((current) => {
      const next = new Set(current)
      next.delete(id)
      return next
    })
  }, [])

  const value = useMemo(() => ({ notify }), [notify])
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="toast-region"
        aria-live="polite"
        aria-label="Notifications"
      >
        {toasts.map((toast) => (
          <article
            className={`toast toast-${toast.kind}`}
            key={toast.id}
            onMouseEnter={() => pause(toast.id)}
            onMouseLeave={() => resume(toast.id)}
            onFocusCapture={() => pause(toast.id)}
            onBlurCapture={() => resume(toast.id)}
          >
            <FontAwesomeIcon
              icon={toastIcons[toast.kind]}
              className="toast-icon"
              aria-hidden="true"
            />
            <div>
              <strong>{toast.title}</strong>
              {toast.message ? <p>{toast.message}</p> : null}
            </div>
            <button
              type="button"
              className="toast-dismiss"
              aria-label={`Dismiss ${toast.title}`}
              onClick={() => dismiss(toast.id)}
            >
              <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used within ToastProvider')
  return context
}
