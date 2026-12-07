import { API_BASE_URL } from './constants'

export const formatDate = (value) => {
  if (!value) return '-'
  const date = new Date(value)
  if (isNaN(date.getTime())) return '-'
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export const formatTime = (value) => {
  if (!value) return ''
  const date = new Date(value)
  if (isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

export const timeAgo = (value) => {
  if (!value) return ''
  const diff = Math.floor((Date.now() - new Date(value).getTime()) / 1000)
  if (isNaN(diff)) return ''
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`
  return formatDate(value)
}

export const getInitials = (name = '') => {
  const letters = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('')
  return letters || 'U'
}

export const truncate = (text = '', length = 110) => {
  if (!text) return ''
  return text.length > length ? text.slice(0, length).trim() + '...' : text
}

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  const data = err?.response?.data
  if (data?.message) return data.message
  if (data?.error) return data.error
  if (typeof data === 'string' && data.trim()) return data
  if (err?.message === 'Network Error') {
    return 'Cannot reach the server. Make sure the backend is running.'
  }
  return fallback
}

export const toList = (data) => {
  if (Array.isArray(data)) return data
  if (data && Array.isArray(data.content)) return data.content
  return []
}

export const statusClass = (status = '') =>
  'badge badge-' + status.toLowerCase().replace(/_/g, '-')

export const parseSkills = (text = '') =>
  text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

export const fileUrl = (url) => {
  if (!url) return ''
  return url.startsWith('http') ? url : API_BASE_URL + url
}

export const profileCompleteness = (profile) => {
  if (!profile) return 0
  const checks = [
    !!profile.name,
    !!profile.college,
    !!profile.education,
    Array.isArray(profile.skills) && profile.skills.length > 0,
    !!profile.portfolioLink,
    !!profile.bio,
  ]
  const done = checks.filter(Boolean).length
  return Math.round((done / checks.length) * 100)
}


