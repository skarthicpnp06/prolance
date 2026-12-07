import api from './axiosConfig'

export const getAdminStats = () => api.get('/admin/stats')
export const getAllUsers = () => api.get('/admin/users')
export const toggleBlockUser = (id) => api.put(`/admin/users/${id}/block`)
export const getAllJobsAdmin = () => api.get('/admin/jobs')
export const deleteJobAdmin = (id) => api.delete(`/admin/jobs/${id}`)
