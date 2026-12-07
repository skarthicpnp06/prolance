import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getJobById } from '../api/jobApi'
import { getApplicantsForJob, updateApplicationStatus } from '../api/applicationApi'
import Loader from '../components/Loader'
import Notification from '../components/Notification'
import { APPLICATION_STATUS, STATUS_LABELS } from '../utils/constants'
import { formatDate, getErrorMessage, getInitials, statusClass, toList } from '../utils/helpers'
import './Applicants.css'

export default function Applicants() {
  const { jobId } = useParams()
  const [job, setJob] = useState(null)
  const [applicants, setApplicants] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([getJobById(jobId), getApplicantsForJob(jobId)])
      .then(([jobRes, appRes]) => {
        if (cancelled) return
        setJob(jobRes.data)
        setApplicants(toList(appRes.data))
        setError('')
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
  }, [jobId, reloadKey])

  const handleDecision = async (id, status) => {
    try {
      await updateApplicationStatus(id, status)
      setToast({
        message: status === APPLICATION_STATUS.ACCEPTED ? 'Applicant accepted. Chat is now open.' : 'Applicant rejected.',
        type: 'success',
      })
      setReloadKey((k) => k + 1)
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

      <Link to="/dashboard" className="back-link">
        &larr; Back to dashboard
      </Link>

      <h1 className="page-title">Applicants</h1>
      <p className="page-subtitle">
        {job ? (
          <>
            For: <Link to={`/jobs/${job.id}`}>{job.title}</Link> &middot; Budget Rs {job.budget}
          </>
        ) : (
          'Review proposals and choose a student'
        )}
      </p>

      {error && <div className="error-msg">{error}</div>}

      {applicants.length === 0 ? (
        <div className="card empty-state">No one has applied yet.</div>
      ) : (
        <div className="applicant-list">
          {applicants.map((app) => {
            const skills = Array.isArray(app.studentSkills) ? app.studentSkills : []
            return (
              <div key={app.id} className="card applicant">
                <div className="row">
                  <div className="avatar">{getInitials(app.studentName)}</div>
                  <div>
                    <Link to={`/profile/${app.studentId}`} className="applicant-name">
                      {app.studentName}
                    </Link>
                    <p className="muted">
                      {app.studentCollege || 'College not added'}
                      {app.studentRating ? ` \u00B7 \u2605 ${Number(app.studentRating).toFixed(1)}` : ''}
                    </p>
                  </div>
                  <span className="spacer"></span>
                  <span className={statusClass(app.status)}>{STATUS_LABELS[app.status]}</span>
                </div>

                <div>
                  {skills.map((skill) => (
                    <span key={skill} className="tag">
                      {skill}
                    </span>
                  ))}
                </div>

                <p className="applicant-proposal">{app.proposal}</p>
                <p>
                  <strong>Asking price: Rs {app.expectedPrice}</strong>{' '}
                  <span className="muted">&middot; Applied {formatDate(app.appliedAt)}</span>
                </p>

                <div className="row">
                  {app.status === APPLICATION_STATUS.PENDING && (
                    <>
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleDecision(app.id, APPLICATION_STATUS.ACCEPTED)}
                      >
                        Accept
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDecision(app.id, APPLICATION_STATUS.REJECTED)}
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {app.status === APPLICATION_STATUS.ACCEPTED && (
                    <Link
                      to={`/chat/${app.studentId}?job=${app.jobId}`}
                      className="btn btn-primary btn-sm"
                    >
                      Chat
                    </Link>
                  )}
                  <Link to={`/profile/${app.studentId}`} className="btn btn-outline btn-sm">
                    View profile
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

