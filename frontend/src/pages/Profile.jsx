import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getMyProfile, getUserById, updateMyProfile } from '../api/userApi'
import { getReviewsForUser } from '../api/reviewApi'
import Loader from '../components/Loader'
import Notification from '../components/Notification'
import {
  formatDate,
  getErrorMessage,
  getInitials,
  parseSkills,
  profileCompleteness,
  toList,
} from '../utils/helpers'
import './Profile.css'

const stars = (n) => '\u2605'.repeat(Math.round(n || 0)) + '\u2606'.repeat(5 - Math.round(n || 0))

export default function Profile() {
  const { userId } = useParams()
  const { user, updateUser } = useAuth()
  const isOwn = !userId || String(userId) === String(user.id)

  const [profile, setProfile] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [form, setForm] = useState({
    name: '',
    college: '',
    education: '',
    skillsText: '',
    portfolioLink: '',
    bio: '',
  })

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    const load = async () => {
      try {
        const res = isOwn ? await getMyProfile() : await getUserById(userId)
        if (cancelled) return
        const data = res.data
        setProfile(data)
        setForm({
          name: data.name || '',
          college: data.college || '',
          education: data.education || '',
          skillsText: Array.isArray(data.skills) ? data.skills.join(', ') : '',
          portfolioLink: data.portfolioLink || '',
          bio: data.bio || '',
        })
        setError('')

        try {
          const revRes = await getReviewsForUser(data.id)
          if (!cancelled) setReviews(toList(revRes.data))
        } catch {
          if (!cancelled) setReviews([])
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the profile.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [userId, isOwn])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setToast({ message: 'Name cannot be empty.', type: 'error' })
      return
    }
    setSaving(true)
    try {
      const res = await updateMyProfile({
        name: form.name.trim(),
        college: form.college,
        education: form.education,
        skills: parseSkills(form.skillsText),
        portfolioLink: form.portfolioLink,
        bio: form.bio,
      })
      setProfile(res.data)
      updateUser({ name: res.data.name })
      setEditing(false)
      setToast({ message: 'Profile updated.', type: 'success' })
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader />

  if (error || !profile) {
    return (
      <div className="container">
        <div className="error-msg">{error || 'Profile not found.'}</div>
      </div>
    )
  }

  const skills = Array.isArray(profile.skills) ? profile.skills : []
  const percent = profileCompleteness(profile)

  return (
    <div className="container profile-page">
      <Notification
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <div className="card profile-head">
        <div className="avatar profile-avatar">{getInitials(profile.name)}</div>
        <div className="profile-head-info">
          <h1>{profile.name}</h1>
          <p className="muted">
            {profile.role === 'CLIENT' ? 'Client' : profile.role === 'ADMIN' ? 'Admin' : 'Student'}
            {profile.college ? ` \u00B7 ${profile.college}` : ''}
          </p>
          <p className="profile-rating">
            {stars(profile.rating)}{' '}
            <span className="muted">
              {profile.rating ? Number(profile.rating).toFixed(1) : 'No ratings'} ({reviews.length}{' '}
              reviews)
            </span>
          </p>
          {profile.verified && <span className="badge badge-accepted">Verified student</span>}
        </div>
        {isOwn && !editing && (
          <button className="btn btn-outline" onClick={() => setEditing(true)}>
            Edit profile
          </button>
        )}
      </div>

      {isOwn && (
        <div className="card completeness">
          <div className="row">
            <strong>Profile completeness</strong>
            <span className="spacer"></span>
            <strong>{percent}%</strong>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${percent}%` }}></div>
          </div>
          {percent < 100 && (
            <p className="muted">Add skills, education, a portfolio link, and a bio to reach 100%.</p>
          )}
        </div>
      )}

      {editing ? (
        <form className="card" onSubmit={handleSave}>
          <h2 className="section-title">Edit profile</h2>

          <div className="form-group">
            <label htmlFor="name">Full name</label>
            <input id="name" name="name" value={form.name} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="college">College</label>
            <input id="college" name="college" value={form.college} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="education">Education</label>
            <input
              id="education"
              name="education"
              placeholder="e.g. B.Sc Information Technology, 3rd year"
              value={form.education}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label htmlFor="skillsText">Skills (comma separated)</label>
            <input
              id="skillsText"
              name="skillsText"
              placeholder="e.g. React, Java, Figma"
              value={form.skillsText}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label htmlFor="portfolioLink">Portfolio link</label>
            <input
              id="portfolioLink"
              name="portfolioLink"
              placeholder="https://"
              value={form.portfolioLink}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label htmlFor="bio">About you</label>
            <textarea id="bio" name="bio" value={form.bio} onChange={handleChange} />
          </div>

          <div className="row">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
            <button className="btn btn-outline" type="button" onClick={() => setEditing(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-2 profile-info">
          <div className="card">
            <h2 className="section-title">About</h2>
            <p>{profile.bio || 'No bio added yet.'}</p>

            <h3 className="profile-label">Education</h3>
            <p>{profile.education || '-'}</p>

            <h3 className="profile-label">Portfolio</h3>
            {profile.portfolioLink ? (
              <a href={profile.portfolioLink} target="_blank" rel="noreferrer">
                {profile.portfolioLink}
              </a>
            ) : (
              <p>-</p>
            )}
          </div>

          <div className="card">
            <h2 className="section-title">Skills</h2>
            {skills.length === 0 && <p className="muted">No skills added yet.</p>}
            <div>
              {skills.map((skill) => (
                <span key={skill} className="tag">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <h2 className="section-title profile-reviews-title">Reviews</h2>
      {reviews.length === 0 ? (
        <div className="card empty-state">No reviews yet.</div>
      ) : (
        <div className="profile-reviews">
          {reviews.map((review) => (
            <div key={review.id} className="card">
              <div className="row">
                <strong>{review.reviewerName}</strong>
                <span className="profile-stars">{stars(review.rating)}</span>
                <span className="spacer"></span>
                <span className="muted">{formatDate(review.createdAt)}</span>
              </div>
              {review.jobTitle && <p className="muted">Job: {review.jobTitle}</p>}
              <p>{review.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

