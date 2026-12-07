import { useEffect } from 'react'
import './Notification.css'

export default function Notification({ message, type = 'success', onClose }) {
  useEffect(() => {
    if (!message) return undefined
    const timer = setTimeout(() => {
      if (onClose) onClose()
    }, 3500)
    return () => clearTimeout(timer)
  }, [message, onClose])

  if (!message) return null

  return (
    <div className={`toast toast-${type}`} role="status">
      <span>{message}</span>
      <button className="toast-close" onClick={onClose} aria-label="Close">
        {'\u2715'}
      </button>
    </div>
  )
}
