import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getUnreadCount } from '../api/notificationApi'
import { getInitials } from '../utils/helpers'
import { ROLES } from '../utils/constants'
import './Navbar.css'

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!isAuthenticated) return undefined
    let active = true

    const loadCount = async () => {
      try {
        const res = await getUnreadCount()
        const count = typeof res.data === 'number' ? res.data : res.data?.count || 0
        if (active) setUnread(count)
      } catch {
        // ignore errors, badge just stays as it is
      }
    }

    loadCount()
    const id = setInterval(loadCount, 30000)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [isAuthenticated])

  const handleLogout = () => {
    logout()
    setOpen(false)
    navigate('/login')
  }

  const close = () => setOpen(false)

  const linkClass = ({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" onClick={close}>
          Pro<span>Lance</span>
        </Link>

        <button className="navbar-toggle" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? '\u2715' : '\u2630'}
        </button>

        <nav className={open ? 'navbar-links open' : 'navbar-links'}>
          {!isAuthenticated && (
            <>
              <NavLink to="/login" className={linkClass} onClick={close}>
                Login
              </NavLink>
              <NavLink to="/register" className={linkClass} onClick={close}>
                Register
              </NavLink>
            </>
          )}

          {isAuthenticated && user?.role === ROLES.ADMIN && (
            <>
              <NavLink to="/admin" className={linkClass} onClick={close}>
                Admin
              </NavLink>
              <NavLink to="/jobs" className={linkClass} onClick={close}>
                Jobs
              </NavLink>
            </>
          )}

          {isAuthenticated && user?.role === ROLES.STUDENT && (
            <>
              <NavLink to="/dashboard" className={linkClass} onClick={close}>
                Dashboard
              </NavLink>
              <NavLink to="/jobs" className={linkClass} onClick={close}>
                Find Jobs
              </NavLink>
              <NavLink to="/my-applications" className={linkClass} onClick={close}>
                My Applications
              </NavLink>
              <NavLink to="/chat" className={linkClass} onClick={close}>
                Chat
              </NavLink>
              <NavLink to="/reviews" className={linkClass} onClick={close}>
                Reviews
              </NavLink>
            </>
          )}

          {isAuthenticated && user?.role === ROLES.CLIENT && (
            <>
              <NavLink to="/dashboard" className={linkClass} onClick={close}>
                Dashboard
              </NavLink>
              <NavLink to="/jobs" className={linkClass} onClick={close}>
                Browse Jobs
              </NavLink>
              <NavLink to="/post-job" className={linkClass} onClick={close}>
                Post Job
              </NavLink>
              <NavLink to="/chat" className={linkClass} onClick={close}>
                Chat
              </NavLink>
              <NavLink to="/reviews" className={linkClass} onClick={close}>
                Reviews
              </NavLink>
            </>
          )}

          {isAuthenticated && (
            <>
              <NavLink to="/notifications" className={linkClass} onClick={close}>
                Notifications
                {unread > 0 && <span className="nav-badge">{unread}</span>}
              </NavLink>
              <NavLink to="/settings" className={linkClass} onClick={close}>
                Settings
              </NavLink>
              <Link to="/profile" className="nav-avatar" onClick={close} title="My profile">
                {getInitials(user?.name)}
              </Link>
              <button className="nav-logout" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}


