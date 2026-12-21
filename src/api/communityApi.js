import api from "./axios";

export const communityApi = {
  getPosts: (params = {}) => api.get("/api/community/posts", { params }).then((r) => r.data),
  getPostById: (postId) => api.get(`/api/community/posts/${postId}`).then((r) => r.data),
  createPost: (payload) => api.post("/api/community/posts", payload).then((r) => r.data),
  updatePost: (postId, payload) => api.patch(`/api/community/posts/${postId}`, payload).then((r) => r.data),
  deletePost: (postId) => api.delete(`/api/community/posts/${postId}`).then((r) => r.data),

  votePost: (postId, value) => api.put(`/api/community/posts/${postId}/vote`, { value }).then((r) => r.data),
  removeVote: (postId) => api.delete(`/api/community/posts/${postId}/vote`).then((r) => r.data),

  savePost: (postId) => api.put(`/api/community/posts/${postId}/save`).then((r) => r.data),
  unsavePost: (postId) => api.delete(`/api/community/posts/${postId}/save`).then((r) => r.data),

  getReplies: (postId, params = {}) => api.get(`/api/community/posts/${postId}/replies`, { params }).then((r) => r.data),
  createReply: (postId, content, parentReplyId = null) =>
    api.post(`/api/community/posts/${postId}/replies`, { content, parentReplyId }).then((r) => r.data),
  updateReply: (replyId, content) => api.patch(`/api/community/replies/${replyId}`, { content }).then((r) => r.data),
  deleteReply: (replyId) => api.delete(`/api/community/replies/${replyId}`).then((r) => r.data),
  voteReply: (replyId, value) => api.put(`/api/community/replies/${replyId}/vote`, { value }).then((r) => r.data),
  removeReplyVote: (replyId) => api.delete(`/api/community/replies/${replyId}/vote`).then((r) => r.data),

  getSavedPosts: () => api.get("/api/community/saved").then((r) => r.data),
  getVotedPosts: (filter = "all") => api.get("/api/community/voted-posts", { params: { filter } }).then((r) => r.data),
  getMyPosts: (type) => api.get("/api/community/my-posts", { params: type ? { type } : {} }).then((r) => r.data),
  getMyReplies: (params = {}) => api.get("/api/community/my-replies", { params }).then((r) => r.data),

  getPopularSpaces: (limit = 10) => api.get("/api/community/popular-spaces", { params: { limit } }).then((r) => r.data),
  getTrendingTopics: (limit = 10) => api.get("/api/community/trending-topics", { params: { limit } }).then((r) => r.data),
  getMentionSuggestions: (q = "") => api.get("/api/community/mentions/suggestions", { params: { q } }).then((r) => r.data),
};
