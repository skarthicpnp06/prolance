import api from './axiosConfig'

export const getJobs = (params = {}) => api.get('/jobs', { params })
export const getJobById = (id) => api.get(`/jobs/${id}`)
export const createJob = (data) => api.post('/jobs', data)
export const updateJob = (id, data) => api.put(`/jobs/${id}`, data)
export const deleteJob = (id) => api.delete(`/jobs/${id}`)
export const getMyJobs = () => api.get('/jobs/my')
export const updateJobStatus = (id, status) =>
  api.put(`/jobs/${id}/status`, null, { params: { status } })
export const saveJob = (id) => api.post(`/jobs/${id}/save`)
export const unsaveJob = (id) => api.delete(`/jobs/${id}/save`)
export const getSavedJobs = () => api.get('/jobs/saved')
