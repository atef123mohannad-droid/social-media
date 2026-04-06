import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    (import.meta.env.DEV ? 'http://localhost:5005/api' : '/api'),
});

// Cache the token after the first parse so we're not JSON.parsing localStorage
// on every single request (which adds ~0.1ms per call but also blocks the main thread)
let _cachedToken = null;

function getToken() {
  if (_cachedToken) return _cachedToken;
  try {
    const authState = localStorage.getItem('auth-storage');
    if (authState) {
      const parsed = JSON.parse(authState);
      _cachedToken = parsed.state?.authUser?.token ?? null;
    }
  } catch {
    _cachedToken = null;
  }
  return _cachedToken;
}

// Call this whenever the user logs in / out so the cache is fresh
export function invalidateTokenCache() {
  _cachedToken = null;
}

api.interceptors.request.use(
  (config) => {
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
