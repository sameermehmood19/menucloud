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
  // A redirected API call (e.g. a gateway 301) turns a POST into a GET and returns the wrong thing.
  if (res.redirected) throw new ApiError('The server redirected this request. Check the gateway configuration.', res.status);
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    // An expired/invalid token on a protected call: back to the login page.
    if (res.status === 401 && token && !path.includes('/login')) {
      auth.clear();
      window.dispatchEvent(new Event('menucloud:logout'));
    }
    throw new ApiError((data && data.error) || `Request failed (${res.status})`, res.status);
  }
  // A 2xx without JSON means something other than our API answered (for example the web page).
  if (res.status !== 204 && data === null) throw new ApiError('The server sent an unexpected response.', res.status);
  return data;
}

// Never send a request for "undefined": fail with a clear message instead.
function needId(id) {
  if (id === undefined || id === null || id === '' || id === 'undefined') throw new ApiError('Missing restaurant id.', 0);
  return id;
}

// A restaurant row must have an id and a code, otherwise the reply was not what we asked for.
function restaurantRow(data) {
  if (!data || typeof data !== 'object' || !data.id || !data.code) throw new ApiError('The server sent an unexpected response.', 0);
  return data;
}

export const api = {
  login: (email, password) => request('/api/auth/login', { method: 'POST', body: { email, password }, token: null }),
  restaurants: async () => {
    const list = await request('/api/restaurants');
    if (!Array.isArray(list)) throw new ApiError('The server sent an unexpected response.', 0);
    return list;
  },
  restaurant: async (id) => restaurantRow(await request(`/api/restaurants/${needId(id)}`)),
  createRestaurant: async (data) => restaurantRow(await request('/api/restaurants', { method: 'POST', body: data })),
  updateRestaurant: async (id, data) => restaurantRow(await request(`/api/restaurants/${needId(id)}`, { method: 'PUT', body: data })),
  setSubscription: async (id, is_active) => restaurantRow(await request(`/api/restaurants/${needId(id)}/subscription`, { method: 'PATCH', body: { is_active } })),
  deleteRestaurant: (id) => request(`/api/restaurants/${needId(id)}`, { method: 'DELETE' }),
  activity: async () => {
    const list = await request('/api/restaurants/activity');
    if (!Array.isArray(list)) throw new ApiError('The server sent an unexpected response.', 0);
    return list;
  },
  history: async (id) => {
    const data = await request(`/api/menus/${needId(id)}/history`);
    if (!data || !Array.isArray(data.menus)) throw new ApiError('The server sent an unexpected response.', 0);
    return data;
  },
  changePassword: (currentPassword, newPassword) => request('/api/auth/change-password', { method: 'POST', body: { currentPassword, newPassword } }),
  info: () => request('/api/menus/info'),
  publicRestaurant: (code) => request(`/api/restaurants/public/${encodeURIComponent(code)}`, { token: null }),

  // XHR (not fetch) so we can report upload progress.
  uploadMenu(id, file, onProgress) {
    return new Promise((resolve, reject) => {
      try { needId(id); } catch (err) { reject(err); return; }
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
        if (xhr.status >= 200 && xhr.status < 300) {
          if (data && data.menu) resolve(data);
          else reject(new ApiError('The server sent an unexpected response.', xhr.status));
        }
        else reject(new ApiError((data && data.error) || `Upload failed (${xhr.status})`, xhr.status));
      };
      xhr.onerror = () => reject(new ApiError('Network error during upload.', 0));
      xhr.send(form);
    });
  },
};
