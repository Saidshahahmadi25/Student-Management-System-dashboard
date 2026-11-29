// api/endpoints.js
// Every backend call the dashboard makes, grouped by resource.
// Each function returns the JSON body from the server (not the axios response).

import api from './client'

const body = (res) => res.data

// Drop empty filters so URLs stay clean: { search: '', page: 1 } -> { page: 1 }
const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials).then(body),
  register: (data) => api.post('/auth/register', data).then(body),
  me: () => api.get('/auth/me').then(body),
  updateMe: (data) => api.put('/auth/me', data).then(body),
  changePassword: (data) => api.put('/auth/password', data).then(body),
}

export const usersApi = {
  list: (params) => api.get('/users', { params: clean(params) }).then(body),
  create: (data) => api.post('/users', data).then(body),
  update: (id, data) => api.put(`/users/${id}`, data).then(body),
  remove: (id) => api.delete(`/users/${id}`).then(body),
}

export const studentsApi = {
  list: (params) => api.get('/students', { params: clean(params) }).then(body),
}

export const teachersApi = {
  list: (params) => api.get('/teachers', { params: clean(params) }).then(body),
}

export const assignmentsApi = {
  list: (params) => api.get('/assignments', { params: clean(params) }).then(body),
  subjects: () => api.get('/assignments/subjects').then(body),
  get: (id) => api.get(`/assignments/${id}`).then(body),
  create: (data) => api.post('/assignments', data).then(body),
  update: (id, data) => api.put(`/assignments/${id}`, data).then(body),
  remove: (id) => api.delete(`/assignments/${id}`).then(body),
}

export const submissionsApi = {
  submit: (data) => api.post('/submissions', data).then(body),
  mine: (params) => api.get('/submissions/me', { params: clean(params) }).then(body),
  list: (params) => api.get('/submissions', { params: clean(params) }).then(body),
  get: (id) => api.get(`/submissions/${id}`).then(body),
  review: (id, data) => api.put(`/submissions/${id}/review`, data).then(body),
}

export const dashboardApi = {
  stats: () => api.get('/dashboard/stats').then(body),
  trends: (range = 30) => api.get('/dashboard/trends', { params: { range } }).then(body),
  activity: (limit = 8) => api.get('/dashboard/activity', { params: { limit } }).then(body),
}

export const reportsApi = {
  get: (params) => api.get('/reports', { params: clean(params) }).then(body),
}

export const visitorsApi = {
  list: (params) => api.get('/visitors', { params: clean(params) }).then(body),
  export: (params) => api.get('/visitors/export', { params: clean(params) }).then(body),
  stats: (params) => api.get('/visitors/stats', { params: clean(params) }).then(body),
  daily: (range = 30, tz) => api.get('/visitors/daily', { params: clean({ range, tz }) }).then(body),
  create: (data) => api.post('/visitors', data).then(body),
  update: (id, data) => api.put(`/visitors/${id}`, data).then(body),
  checkOut: (id) => api.patch(`/visitors/${id}/checkout`).then(body),
  remove: (id) => api.delete(`/visitors/${id}`).then(body),
}

export const systemApi = {
  health: () => api.get('/health').then(body),
}
