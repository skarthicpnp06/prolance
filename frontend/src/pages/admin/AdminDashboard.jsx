import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'
import {
  deleteJobAdmin,
  getAdminStats,
  getAllJobsAdmin,
  getAllUsers,
  toggleBlockUser,
} from '../../api/adminApi'
import StatCard from '../../components/StatCard'
import Loader from '../../components/Loader'
import Notification from '../../components/Notification'
import { STATUS_LABELS } from '../../utils/constants'
import { getErrorMessage, statusClass, toList } from '../../utils/helpers'
import './AdminDashboard.css'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend
)

export default function AdminDashboard() {
  const [stats, setStats] = useState({})
  const [users, setUsers] = useState([])
  const [jobs, setJobs] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      const results = await Promise.allSettled([getAdminStats(), getAllUsers(), getAllJobsAdmin()])
      if (cancelled) return
      if (results[0].status === 'fulfilled') setStats(results[0].value.data || {})
      if (results[1].status === 'fulfilled') setUsers(toList(results[1].value.data))
      if (results[2].status === 'fulfilled') setJobs(toList(results[2].value.data))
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
  }, [reloadKey])

  const refresh = () => setReloadKey((k) => k + 1)

  const handleBlock = async (u) => {
    try {
      await toggleBlockUser(u.id)
      setToast({ message: u.blocked ? 'User unblocked.' : 'User blocked.', type: 'success' })
      refresh()
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  const handleDeleteJob = async (id) => {
    if (!window.confirm('Remove this job from the platform?')) return
    try {
      await deleteJobAdmin(id)
      setToast({ message: 'Job removed.', type: 'success' })
      refresh()
    } catch (err) {
      setToast({ message: getErrorMessage(err), type: 'error' })
    }
  }

  const categoryData = stats.jobsByCategory || {}
  const monthData = stats.applicationsPerMonth || {}

  const barData = {
    labels: Object.keys(categoryData),
    datasets: [
      {
        label: 'Jobs',
        data: Object.values(categoryData),
        backgroundColor: '#2563eb',
        borderRadius: 6,
      },
    ],
  }

  const lineData = {
    labels: Object.keys(monthData),
    datasets: [
      {
        label: 'Applications',
        data: Object.values(monthData),
        borderColor: '#16a34a',
        backgroundColor: '#16a34a33',
        tension: 0.3,
        fill: true,
      },
    ],
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
  }

  const filteredUsers = users.filter(
    (u) =>
      (u.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <Loader />

  return (
    <div className="container">
      <Notification
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      <h1 className="page-title">Admin Dashboard</h1>
      <p className="page-subtitle">Monitor users, jobs, and activity</p>

      {error && <div className="error-msg">{error}</div>}

      <div className="grid grid-4 admin-stats">
        <StatCard label="Total Users" value={stats.totalUsers} icon={'\uD83D\uDC65'} color="#2563eb" />
        <StatCard label="Total Jobs" value={stats.totalJobs} icon={'\uD83D\uDCCB'} color="#16a34a" />
        <StatCard label="Applications" value={stats.totalApplications} icon={'\uD83D\uDCE8'} color="#d97706" />
        <StatCard label="Blocked Users" value={stats.blockedUsers} icon={'\uD83D\uDEAB'} color="#dc2626" />
      </div>

      <div className="grid grid-2 admin-charts">
        <div className="card">
          <h2 className="section-title">Jobs per category</h2>
          <div className="chart-box">
            {Object.keys(categoryData).length === 0 ? (
              <p className="muted">No data yet.</p>
            ) : (
              <Bar data={barData} options={chartOptions} />
            )}
          </div>
        </div>
        <div className="card">
          <h2 className="section-title">Applications per month</h2>
          <div className="chart-box">
            {Object.keys(monthData).length === 0 ? (
              <p className="muted">No data yet.</p>
            ) : (
              <Line data={lineData} options={chartOptions} />
            )}
          </div>
        </div>
      </div>

      <div className="card admin-section">
        <div className="row">
          <h2 className="section-title">Manage users</h2>
          <span className="spacer"></span>
          <input
            className="admin-search"
            placeholder="Search name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="5" className="muted">
                    No users found.
                  </td>
                </tr>
              )}
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td>
                    <Link to={`/profile/${u.id}`}>{u.name}</Link>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    <span className={u.blocked ? 'badge badge-blocked' : 'badge badge-active'}>
                      {u.blocked ? 'Blocked' : 'Active'}
                    </span>
                  </td>
                  <td>
                    {u.role !== 'ADMIN' && (
                      <button
                        className={u.blocked ? 'btn btn-success btn-sm' : 'btn btn-danger btn-sm'}
                        onClick={() => handleBlock(u)}
                      >
                        {u.blocked ? 'Unblock' : 'Block'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card admin-section">
        <h2 className="section-title">Manage jobs</h2>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Client</th>
                <th>Budget</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 && (
                <tr>
                  <td colSpan="5" className="muted">
                    No jobs found.
                  </td>
                </tr>
              )}
              {jobs.map((job) => (
                <tr key={job.id}>
                  <td>
                    <Link to={`/jobs/${job.id}`}>{job.title}</Link>
                  </td>
                  <td>{job.clientName}</td>
                  <td>Rs {job.budget}</td>
                  <td>
                    <span className={statusClass(job.status || 'OPEN')}>
                      {STATUS_LABELS[job.status] || 'Open'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDeleteJob(job.id)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
