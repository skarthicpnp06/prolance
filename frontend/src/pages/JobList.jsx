import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getJobs, getSavedJobs, saveJob, unsaveJob } from '../api/jobApi'
import JobCard from '../components/JobCard'
import Loader from '../components/Loader'
import { JOB_CATEGORIES, ROLES } from '../utils/constants'
import { getErrorMessage, toList } from '../utils/helpers'
import './JobList.css'

const emptyFilters = { keyword: '', category: '', maxBudget: '' }

export default function JobList() {
  const { user } = useAuth()
  const isStudent = user?.role === ROLES.STUDENT

  const [filters, setFilters] = useState(emptyFilters)
  const [tab, setTab] = useState('all')
  const [jobs, setJobs] = useState([])
  const [savedIds, setSavedIds] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadJobs = useCallback(async (activeFilters, activeTab) => {
    setLoading(true)
    setError('')
    try {
      if (activeTab === 'saved') {
        const res = await getSavedJobs()
        setJobs(toList(res.data))
      } else {
        const params = {}
        Object.keys(activeFilters).forEach((key) => {
          if (activeFilters[key]) params[key] = activeFilters[key]
        })
        const res = await getJobs(params)
        setJobs(toList(res.data))
      }
    } catch (err) {
      setError(getErrorMessage(err))
      setJobs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadJobs(emptyFilters, tab)
    if (tab === 'all') setFilters(emptyFilters)
  }, [tab, loadJobs])

  useEffect(() => {
    if (!isStudent) return
    getSavedJobs()
      .then((res) => setSavedIds(toList(res.data).map((j) => j.id)))
      .catch(() => {})
  }, [isStudent])

  const handleChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value })

  const handleSearch = (e) => {
    e.preventDefault()
    loadJobs(filters, 'all')
  }

  const handleReset = () => {
    setFilters(emptyFilters)
    loadJobs(emptyFilters, 'all')
  }

  const handleToggleSave = async (job) => {
    const isSaved = savedIds.includes(job.id)
    try {
      if (isSaved) {
        await unsaveJob(job.id)
        setSavedIds(savedIds.filter((id) => id !== job.id))
        if (tab === 'saved') setJobs(jobs.filter((j) => j.id !== job.id))
      } else {
        await saveJob(job.id)
        setSavedIds([...savedIds, job.id])
      }
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <div className="container">
      <h1 className="page-title">{isStudent ? 'Find Jobs' : 'Browse Jobs'}</h1>
      <p className="page-subtitle">Search small, short-term jobs posted by clients</p>

      {isStudent && (
        <div className="tabs">
          <button className={tab === 'all' ? 'tab active' : 'tab'} onClick={() => setTab('all')}>
            All jobs
          </button>
          <button className={tab === 'saved' ? 'tab active' : 'tab'} onClick={() => setTab('saved')}>
            Saved jobs
          </button>
        </div>
      )}

      {tab === 'all' && (
        <form className="card filter-bar" onSubmit={handleSearch}>
          <input
            name="keyword"
            placeholder="Search by title or skill"
            value={filters.keyword}
            onChange={handleChange}
          />
          <select name="category" value={filters.category} onChange={handleChange}>
            <option value="">All categories</option>
            {JOB_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            name="maxBudget"
            placeholder="Max budget (Rs)"
            value={filters.maxBudget}
            onChange={handleChange}
          />
          <button className="btn btn-primary" type="submit">
            Search
          </button>
          <button className="btn btn-outline" type="button" onClick={handleReset}>
            Reset
          </button>
        </form>
      )}

      {error && <div className="error-msg">{error}</div>}

      {loading ? (
        <Loader />
      ) : jobs.length === 0 ? (
        <div className="card empty-state">
          {tab === 'saved' ? 'You have not saved any jobs yet.' : 'No jobs found. Try different filters.'}
        </div>
      ) : (
        <div className="grid grid-3">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              saved={savedIds.includes(job.id)}
              onToggleSave={isStudent ? handleToggleSave : undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}


