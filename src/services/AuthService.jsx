import axios from 'axios';

// Login with a Learning Dashboard account; the backend only lets LD admins in
// and keeps the session in an HttpOnly cookie.
const AUTH_URL = '/api/auth';

export async function getCurrentUser() {
    try {
        const response = await axios.get(`${AUTH_URL}/me`);
        return response.data;
    } catch {
        return null;
    }
}

export async function login(username, password) {
    try {
        const response = await axios.post(`${AUTH_URL}/login`, { username, password });
        return { user: response.data };
    } catch (error) {
        return { error: loginErrorMessage(error) };
    }
}

export async function logout() {
    try {
        await axios.post(`${AUTH_URL}/logout`);
    } catch (error) {
        console.error("Error logging out:", error);
    }
}

export function isAuthRequest(config) {
    const url = config?.url;
    return typeof url === 'string' && (url.startsWith(AUTH_URL) || url.startsWith(`/admin-tool${AUTH_URL}`));
}

function loginErrorMessage(error) {
    switch (error.response?.status) {
        case 401:
            return "Invalid username or password";
        case 403:
            return "Only Learning Dashboard administrators can access the Admin Tool";
        default:
            return error.response?.data?.error || "Could not sign in. Please try again later.";
    }
}
