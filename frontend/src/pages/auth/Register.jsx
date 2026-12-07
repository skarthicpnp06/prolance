import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser, resendOtp, verifyOtp } from '../../api/authApi'
import { ROLES } from '../../utils/constants'
import { getErrorMessage } from '../../utils/helpers'
import './Login.css'
import './Register.css'

export default function Register() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: '',
    email: '',
    college: '',
    role: ROLES.STUDENT,
    password: '',
    confirmPassword: '',
  })
  const [otp, setOtp] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const handleRegister = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (!form.name || !form.email || !form.password) {
      setError('Please fill in all required fields.')
      return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await registerUser({
        name: form.name,
        email: form.email,
        college: form.college,
        role: form.role,
        password: form.password,
      })
      setInfo('We sent a 6-digit OTP to your email.')
      setStep(2)
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed.'))
    } finally {
      setLoading(false)
    }
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP.')
      return
    }

    setLoading(true)
    try {
      await verifyOtp({ email: form.email, otp })
      navigate('/login')
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid or expired OTP.'))
    } finally {
      setLoading(false)
    }
  }

  const handleResend = async () => {
    setError('')
    setInfo('')
    try {
      await resendOtp({ email: form.email })
      setInfo('A new OTP has been sent to your email.')
    } catch (err) {
      setError(getErrorMessage(err, 'Could not resend OTP.'))
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-side">
        <h1>
          Pro<span>Lance</span>
        </h1>
        <p>Join the student freelance community.</p>
        <ul>
          <li>Verified students through college email</li>
          <li>Build your portfolio with real jobs</li>
          <li>Simple, free, and safe</li>
        </ul>
      </div>

      <div className="auth-form-wrap">
        {step === 1 && (
          <form className="auth-form card" onSubmit={handleRegister}>
            <h2>Create account</h2>
            <p className="muted auth-sub">It only takes a minute</p>

            {error && <div className="error-msg">{error}</div>}

            <div className="form-group">
              <label htmlFor="role">I am a</label>
              <select id="role" name="role" value={form.role} onChange={handleChange}>
                <option value={ROLES.STUDENT}>Student (find work)</option>
                <option value={ROLES.CLIENT}>Client (post jobs)</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="name">Full name</label>
              <input id="name" name="name" value={form.name} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label htmlFor="email">
                {form.role === ROLES.STUDENT ? 'College email' : 'Email'}
              </label>
              <input
                id="email"
                type="email"
                name="email"
                placeholder={form.role === ROLES.STUDENT ? 'you@college.edu' : 'you@email.com'}
                value={form.email}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="college">
                {form.role === ROLES.STUDENT ? 'College name' : 'Organization (optional)'}
              </label>
              <input id="college" name="college" value={form.college} onChange={handleChange} />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm password</label>
              <input
                id="confirmPassword"
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
              />
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              {loading ? 'Please wait...' : 'Register'}
            </button>

            <p className="auth-switch">
              Already have an account? <Link to="/login">Login</Link>
            </p>
          </form>
        )}

        {step === 2 && (
          <form className="auth-form card" onSubmit={handleVerify}>
            <h2>Verify your email</h2>
            <p className="muted auth-sub">Enter the OTP sent to {form.email}</p>

            {error && <div className="error-msg">{error}</div>}
            {info && <div className="success-msg">{info}</div>}

            <div className="form-group">
              <label htmlFor="otp">6-digit OTP</label>
              <input
                id="otp"
                className="otp-input"
                maxLength={6}
                inputMode="numeric"
                placeholder="------"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              />
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify and continue'}
            </button>

            <div className="otp-actions">
              <button type="button" className="link-btn" onClick={handleResend}>
                Resend OTP
              </button>
              <button type="button" className="link-btn" onClick={() => setStep(1)}>
                Change email
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}


