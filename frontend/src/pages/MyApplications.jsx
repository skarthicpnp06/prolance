import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyApplications, withdrawApplication } from '../api/applicationApi'
import Loader from '../components/Loader'
import Notification from '../components/Notification'
import { APPLICATION_STATUS, STATUS_LABELS } from '../utils/constants'
import { formatDate, getErrorMessage, statusClass, toList } from '../utils/helpers'
import './MyApplications.css'

const TABS = ['ALL', 'PENDING', 'ACCEPTED', 'REJECTED']

export default function MyApplications() {
  const [applications, setApplications] = useState([])
  const [tab, setTab] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    getMyApplications()
      .then((res) => {
        if (!cancelled) {
          setApplications(toList(res.data))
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
  }, [reloadKey])

  const handleWithdraw = async (id) => {
    if (!window.confirm('Withdraw this application?')) return
    try {
      await withdrawApplication(id)
      setToast({ message: 'Application withdrawn.', type: 'success' })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  const visible =
    tab === 'ALL' ? applications : applications.filter((a) => a.status === tab)

  const countFor = (status) =>
    status === 'ALL' ? applications.length : applications.filter((a) => a.status === status).length

  if (loading) return <Loader />

  return (
    <div className="container">
      <Notification
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <h1 className="page-title">My Applications</h1>
      <p className="page-subtitle">Track every job you have applied for</p>

      {error && <div className="error-msg">{error}</div>}

      <div className="tabs-row">
        {TABS.map((t) => (
          <button
            key={t}
            className={tab === t ? 'tab-btn active' : 'tab-btn'}
            onClick={() => setTab(t)}
          >
            {t === 'ALL' ? 'All' : STATUS_LABELS[t]} ({countFor(t)})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="card empty-state">
          No applications here yet. <Link to="/jobs">Find jobs to apply</Link>
        </div>
      ) : (
        <div className="app-list">
          {visible.map((app) => (
            <div key={app.id} className="card app-item">
              <div className="row">
                <Link to={`/jobs/${app.jobId}`} className="app-title">
                  {app.jobTitle || 'Job'}
                </Link>
                <span className="spacer"></span>
                <span className={statusClass(app.status)}>{STATUS_LABELS[app.status]}</span>
              </div>

              <p className="muted">
                Client: {app.clientName || '-'} &middot; Applied on {formatDate(app.appliedAt)}
              </p>
              <p className="app-proposal">{app.proposal}</p>
              <p>
                <strong>Your price: Rs {app.expectedPrice}</strong>
              </p>

              <div className="row">
                {app.status === APPLICATION_STATUS.PENDING && (
                  <button className="btn btn-danger btn-sm" onClick={() => handleWithdraw(app.id)}>
                    Withdraw
                  </button>
                )}
                {app.status === APPLICATION_STATUS.ACCEPTED && (
                  <Link
                    to={`/chat/${app.clientId}?job=${app.jobId}`}
                    className="btn btn-primary btn-sm"
                  >
                    Chat with client
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

