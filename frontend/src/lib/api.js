// Centralized API helper
// In development: uses VITE_API_URL env var (defaults to http://localhost:3000)
// In production (pkg exe): the backend serves the frontend, so we use relative /api paths
const BASE_URL = import.meta.env.VITE_API_URL || '';

const decodeJwtPayload = (token) => {
    try {
        const payload = token.split('.')[1];
        if (!payload) return null;
        const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
        const decoded = atob(normalized);
        return JSON.parse(decoded);
    } catch (error) {
        return null;
    }
};

export const clearAuth = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user_role');
    localStorage.removeItem('user_name');
};

export const isTokenExpired = (token) => {
    if (!token) return true;
    const payload = decodeJwtPayload(token);
    if (!payload || !payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
};

export const getAuthToken = () => {
    const token = localStorage.getItem('token');
    if (!token) return null;
    if (isTokenExpired(token)) {
        clearAuth();
        return null;
    }
    return token;
};

export const apiFetch = async (path, options = {}) => {
    const url = `${BASE_URL}${path}`;
    const response = await fetch(url, options);
    if (response.status === 401 && !path.includes('/api/login')) {
        clearAuth();
        if (window.location.pathname !== '/login') {
            window.location.href = '/login';
        }
    }
    return response;
};

export const authHeaders = () => {
    const token = getAuthToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const authJsonHeaders = () => ({
    ...authHeaders(),
    'Content-Type': 'application/json'
});
