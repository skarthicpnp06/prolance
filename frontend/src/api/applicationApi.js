import api from './axiosConfig'

export const applyForJob = (data) => api.post('/applications', data)
export const getMyApplications = () => api.get('/applications/my')
export const getApplicantsForJob = (jobId) => api.get(`/applications/job/${jobId}`)
export const updateApplicationStatus = (id, status) =>
  api.put(`/applications/${id}/status`, null, { params: { status } })
export const withdrawApplication = (id) => api.delete(`/applications/${id}`)

