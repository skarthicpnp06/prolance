import api from './axiosConfig'

export const getMyProfile = () => api.get('/users/me')
export const updateMyProfile = (data) => api.put('/users/me', data)
export const getUserById = (id) => api.get(`/users/${id}`)
export const getDashboardStats = () => api.get('/users/me/stats')
export const updateSettings = (data) => api.put('/users/me/settings', data)
export const changePassword = (data) => api.put('/users/me/password', data)