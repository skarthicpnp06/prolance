import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loginUser } from '../../api/authApi'
import { useAuth } from '../../context/AuthContext'
import { ROLES } from '../../utils/constants'
import { getErrorMessage } from '../../utils/helpers'
import './Login.css'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.email || !form.password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)
    try {
      const res = await loginUser(form)
      login(res.data)
      navigate(res.data.user.role === ROLES.ADMIN ? '/admin' : '/dashboard')
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-side">
        <h1>
          Pro<span>Lance</span>
        </h1>
        <p>A freelance marketplace made for students.</p>
        <ul>
          <li>Post and find small freelance jobs</li>
          <li>Apply with a short proposal</li>
          <li>Chat in real time after acceptance</li>
        </ul>
      </div>

      <div className="auth-form-wrap">
        <form className="auth-form card" onSubmit={handleSubmit}>
          <h2>Welcome back</h2>
          <p className="muted auth-sub">Login to your account</p>

          {error && <div className="error-msg">{error}</div>}

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              placeholder="you@college.edu"
              value={form.email}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              name="password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
            />
          </div>

          <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>

          <p className="auth-switch">
            New to ProLance? <Link to="/register">Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  )
}


