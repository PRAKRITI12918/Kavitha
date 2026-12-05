export class ApiError extends Error {
  constructor({ status = 0, message = 'Request failed', details = {}, isNetworkError = false }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.isNetworkError = isNetworkError;
  }

  get isValidation() {
    return this.status === 400;
  }

  get isNotFound() {
    return this.status === 404;
  }

  get isConflict() {
    return this.status === 409;
  }

  get isServerError() {
    return this.status >= 500;
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, headers = {}, signal, keepalive } = options;

  const init = {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
    ...(keepalive ? { keepalive: true } : {}),
  };

  let response;
  try {
    response = await fetch(path, init);
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    throw new ApiError({
      status: 0,
      message: 'Unable to reach Quillora server. Check that the backend is running.',
      details: {},
      isNetworkError: true,
    });
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      message: payload?.message || `Request failed with status ${response.status}`,
      details: payload?.details || {},
      isNetworkError: false,
    });
  }

  return payload;
}

export const apiClient = {
  getHealth() {
    return request('/api/health');
  },

  listBlogs(status) {
    const query = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
    return request(`/api/blogs${query}`);
  },

  getBlog(id, signal) {
    return request(`/api/blogs/${encodeURIComponent(id)}`, { signal });
  },

  createBlog(data) {
    return request('/api/blogs', { method: 'POST', body: data });
  },

  updateBlog(id, data, options = {}) {
    return request(`/api/blogs/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: data,
      keepalive: options.keepalive,
    });
  },

  deleteBlog(id) {
    return request(`/api/blogs/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  listThoughts(category) {
    const query = category && category !== 'ALL' ? `?category=${encodeURIComponent(category)}` : '';
    return request(`/api/thoughts${query}`);
  },

  listThoughtCategories() {
    return request('/api/thoughts/categories');
  },

  createThought(data) {
    return request('/api/thoughts', { method: 'POST', body: data });
  },

  updateThought(id, data) {
    return request(`/api/thoughts/${encodeURIComponent(id)}`, { method: 'PUT', body: data });
  },

  deleteThought(id) {
    return request(`/api/thoughts/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  getDashboardSummary() {
    return request('/api/dashboard/summary');
  },
};
