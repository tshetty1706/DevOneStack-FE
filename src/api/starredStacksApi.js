import api from './axios';

export const starredStacksApi = {
  getStacks: () => api.get('/api/starred-stacks').then((r) => r.data),
  createStack: (payload) => api.post('/api/starred-stacks', payload).then((r) => r.data),
  updateStack: (id, payload) => api.patch(`/api/starred-stacks/${id}`, payload).then((r) => r.data),
  deleteStack: (id) => api.delete(`/api/starred-stacks/${id}`).then((r) => r.data),
  assignSpaceToStacks: (spaceId, stackIds) =>
    api.post('/api/starred-stacks/assign', { spaceId, stackIds }).then((r) => r.data),
  removeSpaceFromStack: (stackId, spaceId) =>
    api.delete(`/api/starred-stacks/${stackId}/spaces/${spaceId}`).then((r) => r.data),
};

export default starredStacksApi;
