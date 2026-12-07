import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { createReview, getPendingReviews, getReviewsForUser } from '../api/reviewApi'
import Loader from '../components/Loader'
import Notification from '../components/Notification'
import { formatDate, getErrorMessage, toList } from '../utils/helpers'
import './Reviews.css'

function StarPicker({ value, onChange }) {
  return (
    <div className="star-picker">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className={n <= value ? 'star on' : 'star'}
          onClick={() => onChange(n)}
          aria-label={`${n} star`}
        >
          {'\u2605'}
        </button>
      ))}
    </div>
  )
}

export default function Reviews() {
  const { user } = useAuth()
  const [pending, setPending] = useState([])
  const [received, setReceived] = useState([])
  const [drafts, setDrafts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const results = await Promise.allSettled([getPendingReviews(), getReviewsForUser(user.id)])
      if (cancelled) return
      if (results[0].status === 'fulfilled') setPending(toList(results[0].value.data))
      if (results[1].status === 'fulfilled') setReceived(toList(results[1].value.data))
      if (results.every((r) => r.status === 'rejected')) {
        setError(getErrorMessage(results[0].reason))
      } else {
        setError('')
      }
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [user.id, reloadKey])

  const getDraft = (jobId) => drafts[jobId] || { rating: 0, comment: '' }

  const setDraft = (jobId, partial) =>
    setDrafts({ ...drafts, [jobId]: { ...getDraft(jobId), ...partial } })

  const handleSubmit = async (item) => {
    const draft = getDraft(item.jobId)
    if (!draft.rating) {
      setToast({ message: 'Please select a star rating.', type: 'error' })
      return
    }
    try {
      await createReview({
        jobId: item.jobId,
        revieweeId: item.revieweeId,
        rating: draft.rating,
        comment: draft.comment,
      })
      setToast({ message: 'Review submitted. Thank you!', type: 'success' })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  if (loading) return <Loader />

  return (
    <div className="container reviews-page">
      <Notification
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <h1 className="page-title">Ratings & Reviews</h1>
      <p className="page-subtitle">Rate the people you worked with after a job is completed</p>

      {error && <div className="error-msg">{error}</div>}

      <h2 className="section-title">Waiting for your review</h2>
      {pending.length === 0 ? (
        <div className="card empty-state">No pending reviews.</div>
      ) : (
        <div className="review-list">
          {pending.map((item) => {
            const draft = getDraft(item.jobId)
            return (
              <div key={`${item.jobId}_${item.revieweeId}`} className="card">
                <p>
                  <strong>{item.jobTitle}</strong>
                </p>
                <p className="muted">Review for {item.revieweeName}</p>
                <StarPicker
                  value={draft.rating}
                  onChange={(n) => setDraft(item.jobId, { rating: n })}
                />
                <textarea
                  placeholder="Write a short comment (optional)"
                  value={draft.comment}
                  onChange={(e) => setDraft(item.jobId, { comment: e.target.value })}
                />
                <button className="btn btn-primary btn-sm" onClick={() => handleSubmit(item)}>
                  Submit review
                </button>
              </div>
            )
          })}
        </div>
      )}

      <h2 className="section-title reviews-received-title">Reviews you received</h2>
      {received.length === 0 ? (
        <div className="card empty-state">No reviews received yet.</div>
      ) : (
        <div className="review-list">
          {received.map((review) => (
            <div key={review.id} className="card">
              <div className="row">
                <strong>{review.reviewerName}</strong>
                <span className="review-stars">
                  {'\u2605'.repeat(review.rating)}
                  {'\u2606'.repeat(5 - review.rating)}
                </span>
                <span className="spacer"></span>
                <span className="muted">{formatDate(review.createdAt)}</span>
              </div>
              {review.jobTitle && <p className="muted">Job: {review.jobTitle}</p>}
              <p>{review.comment || 'No comment.'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

