import { Link } from 'react-router-dom'
import { STATUS_LABELS } from '../utils/constants'
import { formatDate, statusClass, truncate } from '../utils/helpers'
import './JobCard.css'

export default function JobCard({ job, saved = false, onToggleSave }) {
  const skills = Array.isArray(job.skills) ? job.skills : []

  return (
    <div className="card job-card">
      <div className="job-card-top">
        <span className="badge badge-category">{job.category || 'General'}</span>
        <span className={statusClass(job.status || 'OPEN')}>
          {STATUS_LABELS[job.status] || 'Open'}
        </span>
      </div>

      <h3 className="job-card-title">
        <Link to={`/jobs/${job.id}`}>{job.title}</Link>
      </h3>
      <p className="job-card-desc">{truncate(job.description, 120)}</p>

      <div className="job-card-skills">
        {skills.slice(0, 4).map((skill) => (
          <span key={skill} className="tag">
            {skill}
          </span>
        ))}
      </div>

      <div className="job-card-meta">
        <span>
          <strong>Rs {job.budget}</strong>
        </span>
        <span>Due {formatDate(job.deadline)}</span>
      </div>
      <p className="job-card-client">Posted by {job.clientName || 'Client'}</p>

      <div className="row job-card-actions">
        <Link to={`/jobs/${job.id}`} className="btn btn-primary btn-sm">
          View Details
        </Link>
        {onToggleSave && (
          <button
            className="btn btn-outline btn-sm"
            onClick={() => onToggleSave(job)}
            type="button"
          >
            {saved ? 'Saved' : 'Save'}
          </button>
        )}
      </div>
    </div>
  )
}


