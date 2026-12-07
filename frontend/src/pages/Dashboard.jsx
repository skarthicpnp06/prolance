import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getDashboardStats } from '../api/userApi'
import { deleteJob, getJobs, getMyJobs, updateJobStatus } from '../api/jobApi'
import { getConversations } from '../api/chatApi'
import StatCard from '../components/StatCard'
import JobCard from '../components/JobCard'
import Loader from '../components/Loader'
import Notification from '../components/Notification'
import { JOB_STATUS, ROLES, STATUS_LABELS } from '../utils/constants'
import { getErrorMessage, getInitials, statusClass, toList, truncate } from '../utils/helpers'
import './Dashboard.css'

export default function Dashboard() {
  const { user } = useAuth()
  const isClient = user?.role === ROLES.CLIENT

  const [stats, setStats] = useState({})
  const [jobs, setJobs] = useState([])
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const results = await Promise.allSettled([
        getDashboardStats(),
        isClient ? getMyJobs() : getJobs({ size: 4 }),
        getConversations(),
      ])
      if (cancelled) return

      const [statsRes, jobsRes, chatsRes] = results

      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data || {})
      if (jobsRes.status === 'fulfilled') {
        const list = toList(jobsRes.value.data)
        setJobs(isClient ? list : list.slice(0, 4))
      }
      if (chatsRes.status === 'fulfilled') setChats(toList(chatsRes.value.data).slice(0, 4))

      if (results.every((r) => r.status === 'rejected')) {
        setError(getErrorMessage(statsRes.reason))
      } else {
        setError('')
      }
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [isClient, reloadKey])

  const refresh = () => setReloadKey((k) => k + 1)

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this job? This cannot be undone.')) return
    try {
      await deleteJob(id)
      setToast({ message: 'Job deleted.', type: 'success' })
      refresh()
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  const handleComplete = async (id) => {
    try {
      await updateJobStatus(id, JOB_STATUS.COMPLETED)
      setToast({ message: 'Job marked as completed.', type: 'success' })
      refresh()
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  if (loading) return <Loader />

  return (
    <div className="container">
      <Notification
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <h1 className="page-title">Hi, {user?.name?.split(' ')[0] || 'there'}</h1>
      <p className="page-subtitle">
        {isClient ? 'Client dashboard' : 'Student dashboard'}
      </p>

      {error && <div className="error-msg">{error}</div>}

      <div className="grid grid-4 dash-stats">
        {isClient ? (
          <>
            <StatCard label="Posted Jobs" value={stats.postedJobs} icon={'\uD83D\uDCCB'} color="#2563eb" />
            <StatCard label="Applicants" value={stats.totalApplicants} icon={'\uD83D\uDC65'} color="#16a34a" />
            <StatCard label="In Progress" value={stats.inProgress} icon={'\u23F3'} color="#d97706" />
            <StatCard label="Rating" value={stats.rating ? Number(stats.rating).toFixed(1) : '0.0'} icon={'\u2605'} color="#7c3aed" />
          </>
        ) : (
          <>
            <StatCard label="Applied" value={stats.applied} icon={'\uD83D\uDCE8'} color="#2563eb" />
            <StatCard label="Accepted" value={stats.accepted} icon={'\u2705'} color="#16a34a" />
            <StatCard label="Active Chats" value={stats.activeChats} icon={'\uD83D\uDCAC'} color="#d97706" />
            <StatCard label="Rating" value={stats.rating ? Number(stats.rating).toFixed(1) : '0.0'} icon={'\u2605'} color="#7c3aed" />
          </>
        )}
      </div>

      <div className="dash-columns">
        <section className="dash-main">
          <div className="row dash-head">
            <h2 className="section-title">{isClient ? 'My posted jobs' : 'Recommended jobs'}</h2>
            <span className="spacer"></span>
            {isClient ? (
              <Link to="/post-job" className="btn btn-primary btn-sm">
                + Post a job
              </Link>
            ) : (
              <Link to="/jobs" className="btn btn-outline btn-sm">
                See all jobs
              </Link>
            )}
          </div>

          {jobs.length === 0 && (
            <div className="card empty-state">
              {isClient ? 'You have not posted any jobs yet.' : 'No jobs available right now.'}
            </div>
          )}

          {!isClient && (
            <div className="grid grid-2">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}

          {isClient && (
            <div className="dash-job-list">
              {jobs.map((job) => (
                <div key={job.id} className="card dash-job">
                  <div className="row">
                    <Link to={`/jobs/${job.id}`} className="dash-job-title">
                      {job.title}
                    </Link>
                    <span className="spacer"></span>
                    <span className={statusClass(job.status || 'OPEN')}>
                      {STATUS_LABELS[job.status] || 'Open'}
                    </span>
                  </div>
                  <p className="muted">
                    Rs {job.budget} &middot; {job.applicantCount ?? 0} applicant(s)
                  </p>
                  <div className="row dash-job-actions">
                    <Link to={`/applicants/${job.id}`} className="btn btn-primary btn-sm">
                      View applicants
                    </Link>
                    <Link to={`/edit-job/${job.id}`} className="btn btn-outline btn-sm">
                      Edit
                    </Link>
                    {job.status === JOB_STATUS.IN_PROGRESS && (
                      <button className="btn btn-success btn-sm" onClick={() => handleComplete(job.id)}>
                        Mark completed
                      </button>
                    )}
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(job.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="dash-side">
          <h2 className="section-title">Recent chats</h2>
          <div className="card">
            {chats.length === 0 && (
              <p className="muted">No chats yet. Chat opens after an application is accepted.</p>
            )}
            {chats.map((chat) => (
              <Link
                key={`${chat.userId}_${chat.jobId}`}
                to={`/chat/${chat.userId}?job=${chat.jobId}`}
                className="dash-chat"
              >
                <div className="avatar">{getInitials(chat.name)}</div>
                <div className="dash-chat-info">
                  <strong>{chat.name}</strong>
                  <span>{truncate(chat.lastMessage || 'Say hello', 34)}</span>
                </div>
                {chat.unreadCount > 0 && <span className="dash-unread">{chat.unreadCount}</span>}
              </Link>
            ))}
            {chats.length > 0 && (
              <Link to="/chat" className="dash-chat-all">
                Open all chats
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}

