import api from './axiosConfig'

export const createReview = (data) => api.post('/reviews', data)
export const getReviewsForUser = (userId) => api.get(`/reviews/user/${userId}`)
export const getPendingReviews = () => api.get('/reviews/pending')