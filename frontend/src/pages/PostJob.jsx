import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createJob, getJobById, updateJob } from '../api/jobApi'
import Loader from '../components/Loader'
import { JOB_CATEGORIES } from '../utils/constants'
import { getErrorMessage, parseSkills } from '../utils/helpers'
import './PostJob.css'

const emptyForm = {
  title: '',
  description: '',
  category: JOB_CATEGORIES[0],
  budget: '',
  deadline: '',
  skills: '',
}

export default function PostJob() {
  const { id } = useParams()
  const isEdit = !!id
  const navigate = useNavigate()

  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(isEdit)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isEdit) return undefined
    let cancelled = false
    getJobById(id)
      .then((res) => {
        if (cancelled) return
        const job = res.data
        setForm({
          title: job.title || '',
          description: job.description || '',
          category: job.category || JOB_CATEGORIES[0],
          budget: job.budget ?? '',
          deadline: job.deadline ? String(job.deadline).slice(0, 10) : '',
          skills: Array.isArray(job.skills) ? job.skills.join(', ') : '',
        })
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load the job.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, isEdit])

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.title.trim() || !form.description.trim() || !form.budget || !form.deadline) {
      setError('Please fill in title, description, budget, and deadline.')
      return
    }
    if (Number(form.budget) <= 0) {
      setError('Budget must be greater than 0.')
      return
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      budget: Number(form.budget),
      deadline: form.deadline,
      skills: parseSkills(form.skills),
    }

    setSaving(true)
    try {
      if (isEdit) await updateJob(id, payload)
      else await createJob(payload)
      navigate('/dashboard')
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the job.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader />

  return (
    <div className="container post-job">
      <h1 className="page-title">{isEdit ? 'Edit job' : 'Post a new job'}</h1>
      <p className="page-subtitle">Describe the work and students will apply</p>

      <form className="card" onSubmit={handleSubmit}>
        {error && <div className="error-msg">{error}</div>}

        <div className="form-group">
          <label htmlFor="title">Job title</label>
          <input
            id="title"
            name="title"
            placeholder="e.g. Design a logo for our college fest"
            value={form.title}
            onChange={handleChange}
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows="6"
            placeholder="Explain what you need, expected output, and any requirements"
            value={form.description}
            onChange={handleChange}
          />
        </div>

        <div className="post-job-grid">
          <div className="form-group">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" value={form.category} onChange={handleChange}>
              {JOB_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="budget">Budget (Rs)</label>
            <input
              id="budget"
              type="number"
              min="0"
              name="budget"
              value={form.budget}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="deadline">Deadline</label>
            <input
              id="deadline"
              type="date"
              name="deadline"
              value={form.deadline}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="skills">Skills required (comma separated)</label>
          <input
            id="skills"
            name="skills"
            placeholder="e.g. Photoshop, Illustrator, Branding"
            value={form.skills}
            onChange={handleChange}
          />
        </div>

        <div className="row">
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Update job' : 'Post job'}
          </button>
          <button className="btn btn-outline" type="button" onClick={() => navigate(-1)}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

