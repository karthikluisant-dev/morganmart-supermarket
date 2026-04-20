import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://localhost:5001/api'
});

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('msm_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

// Single in-flight refresh promise — concurrent 401s wait on the same call
// instead of each spawning their own /auth/refresh request.
let refreshInFlight = null;

function clearAuthAndRedirect() {
  localStorage.removeItem('msm_token');
  localStorage.removeItem('msm_refresh_token');
  localStorage.removeItem('msm_user');
  // Hard redirect — we don't have access to react-router's navigate here,
  // and a fresh page load is the cleanest way to reset auth-dependent UI.
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    window.location.href = '/login';
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    // Don't try to refresh if:
    //  - it wasn't a 401
    //  - we already retried this request
    //  - the failing call IS /auth/refresh (would loop forever)
    //  - we have no refresh token to use
    const refreshToken = localStorage.getItem('msm_refresh_token');
    if (
      error.response?.status !== 401 ||
      original?._retry ||
      original?.url?.includes('/auth/refresh') ||
      !refreshToken
    ) {
      return Promise.reject(error);
    }

    original._retry = true;

    try {
      if (!refreshInFlight) {
        refreshInFlight = api
          .post('/auth/refresh', { refreshToken })
          .finally(() => { refreshInFlight = null; });
      }
      const { data } = await refreshInFlight;
      localStorage.setItem('msm_token', data.token);
      localStorage.setItem('msm_refresh_token', data.refreshToken);
      localStorage.setItem('msm_user', JSON.stringify(data.user));
      original.headers.Authorization = `Bearer ${data.token}`;
      return api(original);
    } catch (refreshErr) {
      clearAuthAndRedirect();
      return Promise.reject(refreshErr);
    }
  }
);

export default api;
