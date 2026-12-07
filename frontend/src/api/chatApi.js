import api from './axiosConfig'

export const getConversations = () => api.get('/chat/conversations')
export const getChatHistory = (otherUserId, jobId) =>
  api.get(`/chat/history/${otherUserId}`, { params: { jobId } })
export const markChatRead = (otherUserId, jobId) =>
  api.put(`/chat/read/${otherUserId}`, null, { params: { jobId } })
export const uploadChatFile = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return api.post('/chat/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
