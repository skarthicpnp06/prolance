import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { deleteJob as removeJob, getJobById, updateJobStatus } from '../api/jobApi'
import { applyForJob } from '../api/applicationApi'
import { deleteJobAdmin } from '../api/adminApi'
import Loader from '../components/Loader'
import Notification from '../components/Notification'
import { JOB_STATUS, ROLES, STATUS_LABELS } from '../utils/constants'
import { formatDate, getErrorMessage, statusClass } from '../utils/helpers'
import './JobDetails.css'

export default function JobDetails() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [form, setForm] = useState({ proposal: '', expectedPrice: '' })
  const [applying, setApplying] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    getJobById(id)
      .then((res) => {
        if (!cancelled) {
          setJob(res.data)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Job not found.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, reloadKey])

  const isStudent = user?.role === ROLES.STUDENT
  const isAdmin = user?.role === ROLES.ADMIN
  const isOwner = user?.role === ROLES.CLIENT && job && String(job.clientId) === String(user.id)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleApply = async (e) => {
    e.preventDefault()
    if (!form.proposal.trim() || !form.expectedPrice) {
      setToast({ message: 'Please write a proposal and enter your price.', type: 'error' })
      return
    }
    setApplying(true)
    try {
      await applyForJob({
        jobId: id,
        proposal: form.proposal,
        expectedPrice: Number(form.expectedPrice),
      })
      setToast({ message: 'Application sent successfully.', type: 'success' })
      setForm({ proposal: '', expectedPrice: '' })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setToast({ message: getErrorMessage(err, 'Could not apply.'), type: 'error' })
    } finally {
      setApplying(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this job?')) return
    try {
      if (isAdmin) await deleteJobAdmin(id)
      else await removeJob(id)
      navigate(isAdmin ? '/admin' : '/dashboard')
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  const handleComplete = async () => {
    try {
      await updateJobStatus(id, JOB_STATUS.COMPLETED)
      setToast({ message: 'Job marked as completed.', type: 'success' })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  if (loading) return <Loader />

  if (error || !job) {
    return (
      <div className="container">
        <div className="error-msg">{error || 'Job not found.'}</div>
        <Link to="/jobs" className="btn btn-outline">
          Back to jobs
        </Link>
      </div>
    )
  }

  const skills = Array.isArray(job.skills) ? job.skills : []

  return (
    <div className="container job-details">
      <Notification
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <Link to="/jobs" className="back-link">
        &larr; Back to jobs
      </Link>

      <div className="card job-main">
        <div className="row">
          <span className="badge badge-category">{job.category || 'General'}</span>
          <span className={statusClass(job.status || 'OPEN')}>
            {STATUS_LABELS[job.status] || 'Open'}
          </span>
        </div>

        <h1 className="job-title">{job.title}</h1>
        <p className="muted">
          Posted by{' '}
          {job.clientId ? (
            <Link to={`/profile/${job.clientId}`}>{job.clientName || 'Client'}</Link>
          ) : (
            'Client'
          )}{' '}
          on {formatDate(job.createdAt)}
        </p>

        <div className="job-facts">
          <div>
            <span className="fact-label">Budget</span>
            <strong>Rs {job.budget}</strong>
          </div>
          <div>
            <span className="fact-label">Deadline</span>
            <strong>{formatDate(job.deadline)}</strong>
          </div>
          <div>
            <span className="fact-label">Applicants</span>
            <strong>{job.applicantCount ?? 0}</strong>
          </div>
        </div>

        <h3 className="section-title">Description</h3>
        <p className="job-desc">{job.description}</p>

        {skills.length > 0 && (
          <>
            <h3 className="section-title">Skills required</h3>
            <div>
              {skills.map((skill) => (
                <span key={skill} className="tag">
                  {skill}
                </span>
              ))}
            </div>
          </>
        )}

        {isOwner && (
          <div className="row owner-actions">
            <Link to={`/applicants/${job.id}`} className="btn btn-primary">
              View applicants
            </Link>
            <Link to={`/edit-job/${job.id}`} className="btn btn-outline">
              Edit
            </Link>
            {job.status === JOB_STATUS.IN_PROGRESS && (
              <button className="btn btn-success" onClick={handleComplete}>
                Mark completed
              </button>
            )}
            <button className="btn btn-danger" onClick={handleDelete}>
              Delete
            </button>
          </div>
        )}

        {isAdmin && (
          <div className="row owner-actions">
            <button className="btn btn-danger" onClick={handleDelete}>
              Remove job (admin)
            </button>
          </div>
        )}
      </div>

      {isStudent && (
        <div className="card apply-box">
          <h2 className="section-title">Apply for this job</h2>

          {job.hasApplied && (
            <div className="success-msg">
              You have already applied. Track it in{' '}
              <Link to="/my-applications">My Applications</Link>.
            </div>
          )}

          {!job.hasApplied && job.status !== JOB_STATUS.OPEN && (
            <div className="error-msg">This job is no longer accepting applications.</div>
          )}

          {!job.hasApplied && job.status === JOB_STATUS.OPEN && (
            <form onSubmit={handleApply}>
              <div className="form-group">
                <label htmlFor="proposal">Your proposal</label>
                <textarea
                  id="proposal"
                  name="proposal"
                  placeholder="Tell the client why you are the right person for this job"
                  value={form.proposal}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="expectedPrice">Your price (Rs)</label>
                <input
                  id="expectedPrice"
                  type="number"
                  min="0"
                  name="expectedPrice"
                  value={form.expectedPrice}
                  onChange={handleChange}
                />
              </div>
              <button className="btn btn-primary" type="submit" disabled={applying}>
                {applying ? 'Sending...' : 'Send application'}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  )
}


