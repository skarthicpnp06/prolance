import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNotifications, markAllAsRead, markAsRead } from '../api/notificationApi'
import Loader from '../components/Loader'
import { getErrorMessage, timeAgo, toList } from '../utils/helpers'
import './Notifications.css'

const ICONS = {
  APPLICATION: '\uD83D\uDCE8',
  ACCEPTED: '\u2705',
  REJECTED: '\u274C',
  MESSAGE: '\uD83D\uDCAC',
  REVIEW: '\u2B50',
  SYSTEM: '\uD83D\uDD14',
}

export default function Notifications() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getNotifications()
      .then((res) => {
        if (!cancelled) {
          setItems(toList(res.data))
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleOpen = async (item) => {
    if (!item.read) {
      try {
        await markAsRead(item.id)
        setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, read: true } : n)))
      } catch {
        // ignore, still navigate
      }
    }
    if (item.link) navigate(item.link)
  }

  const handleReadAll = async () => {
    try {
      await markAllAsRead()
      setItems((prev) => prev.map((n) => ({ ...n, read: true })))
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  if (loading) return <Loader />

  const unread = items.filter((n) => !n.read).length

  return (
    <div className="container notif-page">
      <div className="row">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">{unread} unread</p>
        </div>
        <span className="spacer"></span>
        {unread > 0 && (
          <button className="btn btn-outline btn-sm" onClick={handleReadAll}>
            Mark all as read
          </button>
        )}
      </div>

      {error && <div className="error-msg">{error}</div>}

      {items.length === 0 ? (
        <div className="card empty-state">You have no notifications.</div>
      ) : (
        <div className="notif-list">
          {items.map((item) => (
            <button
              key={item.id}
              className={item.read ? 'notif-item' : 'notif-item unread'}
              onClick={() => handleOpen(item)}
            >
              <span className="notif-icon">{ICONS[item.type] || ICONS.SYSTEM}</span>
              <span className="notif-text">
                <span>{item.message}</span>
                <small>{timeAgo(item.createdAt)}</small>
              </span>
              {!item.read && <span className="notif-dot"></span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
