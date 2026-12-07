import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { changePassword, updateSettings } from '../api/userApi'
import Notification from '../components/Notification'
import { getErrorMessage } from '../utils/helpers'
import './Settings.css'

export default function Settings() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()

  const [dark, setDark] = useState(localStorage.getItem('theme') === 'dark')
  const [emailAlerts, setEmailAlerts] = useState(user?.emailNotifications !== false)
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ message: '', type: 'success' })

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.body.classList.toggle('dark', next)
    localStorage.setItem('theme', next ? 'dark' : 'light')
  }

  const toggleEmailAlerts = async () => {
    const next = !emailAlerts
    setEmailAlerts(next)
    try {
      await updateSettings({ emailNotifications: next })
      updateUser({ emailNotifications: next })
      setToast({ message: 'Notification setting saved.', type: 'success' })
    } catch (err) {
      setEmailAlerts(!next)
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  const handlePasswordChange = (e) =>
    setPasswords({ ...passwords, [e.target.name]: e.target.value })

  const handlePasswordSubmit = async (e) => {
    e.preventDefault()
    if (!passwords.currentPassword || !passwords.newPassword) {
      setToast({ message: 'Please fill in all password fields.', type: 'error' })
      return
    }
    if (passwords.newPassword.length < 6) {
      setToast({ message: 'New password must be at least 6 characters.', type: 'error' })
      return
    }
    if (passwords.newPassword !== passwords.confirm) {
      setToast({ message: 'New passwords do not match.', type: 'error' })
      return
    }

    setSaving(true)
    try {
      await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      })
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' })
      setToast({ message: 'Password changed successfully.', type: 'success' })
    } catch (err) {
      setToast({ message: getErrorMessage(err, 'Could not change password.'), type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="container settings-page">
      <Notification
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <h1 className="page-title">Settings</h1>
      <p className="page-subtitle">Manage your preferences</p>

      <div className="card setting-row">
        <div>
          <strong>Dark mode</strong>
          <p className="muted">Switch between light and dark theme</p>
        </div>
        <button
          className={dark ? 'switch on' : 'switch'}
          onClick={toggleTheme}
          role="switch"
          aria-checked={dark}
          aria-label="Dark mode"
        >
          <span></span>
        </button>
      </div>

      <div className="card setting-row">
        <div>
          <strong>Email notifications</strong>
          <p className="muted">Get emails for applications, acceptances, and messages</p>
        </div>
        <button
          className={emailAlerts ? 'switch on' : 'switch'}
          onClick={toggleEmailAlerts}
          role="switch"
          aria-checked={emailAlerts}
          aria-label="Email notifications"
        >
          <span></span>
        </button>
      </div>

      <form className="card" onSubmit={handlePasswordSubmit}>
        <h2 className="section-title">Change password</h2>
        <div className="form-group">
          <label htmlFor="currentPassword">Current password</label>
          <input
            id="currentPassword"
            type="password"
            name="currentPassword"
            value={passwords.currentPassword}
            onChange={handlePasswordChange}
          />
        </div>
        <div className="form-group">
          <label htmlFor="newPassword">New password</label>
          <input
            id="newPassword"
            type="password"
            name="newPassword"
            value={passwords.newPassword}
            onChange={handlePasswordChange}
          />
        </div>
        <div className="form-group">
          <label htmlFor="confirm">Confirm new password</label>
          <input
            id="confirm"
            type="password"
            name="confirm"
            value={passwords.confirm}
            onChange={handlePasswordChange}
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Update password'}
        </button>
      </form>

      <div className="card setting-row">
        <div>
          <strong>Logout</strong>
          <p className="muted">Signed in as {user?.email}</p>
        </div>
        <button className="btn btn-danger" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  )
}

