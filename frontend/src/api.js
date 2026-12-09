// Tiny API helper. The JWT lives in localStorage; every call sends it.
const TOKEN_KEY = 'menucloud_token';
const ADMIN_KEY = 'menucloud_admin';

export const auth = {
  get token() { return localStorage.getItem(TOKEN_KEY); },
  get admin() { try { return JSON.parse(localStorage.getItem(ADMIN_KEY)); } catch { return null; } },
  save(token, admin) { localStorage.setItem(TOKEN_KEY, token); localStorage.setItem(ADMIN_KEY, JSON.stringify(admin)); },
  clear() { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(ADMIN_KEY); },
};

export class ApiError extends Error {
  constructor(message, status) { super(message); this.status = status; }
}

async function request(path, { method = 'GET', body, token = auth.token } = {}) {
  const res = await fetch(path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // An expired/invalid token on a protected call: back to the login page.
    if (res.status === 401 && token && !path.includes('/login')) {
      auth.clear();
      window.dispatchEvent(new Event('menucloud:logout'));
    }
    throw new ApiError((data && data.error) || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export const api = {
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password }, token: null }),
  restaurants: () => request('/api/restaurants'),
  restaurant: (id) => request(`/api/restaurants/${id}`),
  createRestaurant: (data) => request('/api/restaurants', { method: 'POST', body: data }),
  setSubscription: (id, is_active) => request(`/api/restaurants/${id}/subscription`, { method: 'PATCH', body: { is_active } }),
  deleteRestaurant: (id) => request(`/api/restaurants/${id}`, { method: 'DELETE' }),
  history: (id) => request(`/api/menus/${id}/history`),
  updateRestaurant: (id, data) => request(`/api/restaurants/${id}`, { method: 'PUT', body: data }),
  activity: () => request('/api/restaurants/activity'),
  changePassword: (currentPassword, newPassword) => request('/api/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  info: () => request('/api/menus/info'),
  publicRestaurant: (code) => request(`/api/restaurants/public/${code}`, { token: null }),

  // XHR (not fetch) so we can report upload progress.
  uploadMenu(id, file, onProgress) {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append('image', file);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `/api/menus/${id}/upload`);
      xhr.setRequestHeader('Authorization', `Bearer ${auth.token}`);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        let data = null;
        try { data = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
        if (xhr.status === 401) { auth.clear(); window.dispatchEvent(new Event('menucloud:logout')); }
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new ApiError((data && data.error) || `Upload failed (${xhr.status})`, xhr.status));
      };
      xhr.onerror = () => reject(new ApiError('Network error during upload.', 0));
      xhr.send(form);
    });
  },
};
