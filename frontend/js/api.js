/* ==========================================================================
   VibeNet API client
   ========================================================================== */

// Detect backend URL (handles both Django hosting and local dev server)
const BACKEND_HOST = window.location.port === '8000' || window.location.hostname === 'localhost' && window.location.port === ''
    ? '' 
    : 'http://localhost:8000';

export const API_BASE = `${BACKEND_HOST}/api`;

const TOKEN_KEY = 'vibenet_access_token';
const REFRESH_KEY = 'vibenet_refresh_token';
const USER_KEY = 'vibenet_user';

let isRefreshing = false;
let refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
    refreshSubscribers.push(cb);
}

function onRefreshed(token) {
    refreshSubscribers.map(cb => cb(token));
    refreshSubscribers = [];
}

// Token helpers
export const TokenManager = {
    getAccess() {
        return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    },
    getRefresh() {
        return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY);
    },
    getUser() {
        const u = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
        return u ? JSON.parse(u) : null;
    },
    set(access, refresh, user, rememberMe = true) {
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem(TOKEN_KEY, access);
        if (refresh) storage.setItem(REFRESH_KEY, refresh);
        if (user) storage.setItem(USER_KEY, JSON.stringify(user));
    },
    setUser(user) {
        const rememberMe = !!localStorage.getItem(TOKEN_KEY);
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem(USER_KEY, JSON.stringify(user));
    },
    clear() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(REFRESH_KEY);
        localStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(REFRESH_KEY);
        sessionStorage.removeItem(USER_KEY);
    },
    isAuthenticated() {
        return !!this.getAccess();
    }
};

// Generic request wrapper
async function request(endpoint, options = {}) {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}/${endpoint.replace(/^\//, '')}`;
    
    // Set headers
    const headers = options.headers || {};
    if (!(options.body instanceof FormData)) {
        headers['Content-Type'] = headers['Content-Type'] || 'application/json';
    }
    
    // Attach auth token if available
    const access = TokenManager.getAccess();
    if (access) {
        headers['Authorization'] = `Bearer ${access}`;
    }

    const config = {
        ...options,
        headers
    };

    try {
        const response = await fetch(url, config);
        
        // Handle 401 Token Expiry
        if (response.status === 401 && TokenManager.getRefresh() && !endpoint.includes('login') && !endpoint.includes('refresh')) {
            return new Promise((resolve, reject) => {
                subscribeTokenRefresh(async (newToken) => {
                    config.headers['Authorization'] = `Bearer ${newToken}`;
                    try {
                        const retryResponse = await fetch(url, config);
                        resolve(await handleResponse(retryResponse));
                    } catch (err) {
                        reject(err);
                    }
                });

                if (!isRefreshing) {
                    isRefreshing = true;
                    performTokenRefresh()
                        .then((newToken) => {
                            isRefreshing = false;
                            onRefreshed(newToken);
                        })
                        .catch((err) => {
                            isRefreshing = false;
                            TokenManager.clear();
                            window.location.hash = '#/login';
                            reject(err);
                        });
                }
            });
        }

        return await handleResponse(response);
    } catch (error) {
        console.error(`API Request Failed for ${endpoint}:`, error);
        throw error;
    }
}

// Token refresh request
async function performTokenRefresh() {
    const refresh = TokenManager.getRefresh();
    if (!refresh) throw new Error("No refresh token");

    const res = await fetch(`${API_BASE}/token/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh })
    });

    if (!res.ok) {
        throw new Error("Failed to refresh token");
    }

    const data = await res.json();
    TokenManager.set(data.access, data.refresh, null);
    return data.access;
}

// Response helper
async function handleResponse(response) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const data = isJson ? await response.json() : null;

    if (!response.ok) {
        const error = {
            status: response.status,
            statusText: response.statusText,
            data: data
        };
        throw error;
    }
    return data;
}

// API Endpoint wrappers
export const api = {
    auth: {
        async register(username, email, password, confirm_password, full_name) {
            return request('/register', {
                method: 'POST',
                body: JSON.stringify({ username, email, password, confirm_password, full_name })
            });
        },
        async login(username, password, rememberMe = true) {
            const data = await request('/login', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });
            TokenManager.set(data.access, data.refresh, data.user, rememberMe);
            return data;
        },
        async logout() {
            const refresh = TokenManager.getRefresh();
            try {
                if (refresh) {
                    await request('/logout', {
                        method: 'POST',
                        body: JSON.stringify({ refresh })
                    });
                }
            } finally {
                TokenManager.clear();
            }
        }
    },
    profile: {
        async get() {
            return request('/profile');
        },
        async getByUsername(username) {
            return request(`/profile/${username}`);
        },
        async update(full_name, bio, imageFile) {
            const formData = new FormData();
            formData.append('full_name', full_name);
            formData.append('bio', bio);
            if (imageFile) {
                formData.append('profile_image', imageFile);
            }
            return request('/profile/update', {
                method: 'PUT',
                body: formData
            });
        },
        async changePassword(old_password, new_password, confirm_password) {
            return request('/profile/change-password', {
                method: 'PUT',
                body: JSON.stringify({ old_password, new_password, confirm_password })
            });
        }
    },
    posts: {
        async list(username = '', page = 1) {
            let endpoint = `/posts?page=${page}`;
            if (username) {
                endpoint += `&username=${username}`;
            }
            return request(endpoint);
        },
        async create(imageFile, caption) {
            const formData = new FormData();
            formData.append('image', imageFile);
            formData.append('caption', caption);
            return request('/posts', {
                method: 'POST',
                body: formData
            });
        },
        async get(id) {
            return request(`/posts/${id}`);
        },
        async delete(id) {
            return request(`/posts/${id}`, {
                method: 'DELETE'
            });
        }
    },
    likes: {
        async like(postId) {
            return request(`/posts/${postId}/like`, {
                method: 'POST'
            });
        },
        async unlike(postId) {
            return request(`/posts/${postId}/unlike`, {
                method: 'DELETE'
            });
        }
    },
    comments: {
        async list(postId) {
            return request(`/posts/${postId}/comments`);
        },
        async create(postId, commentText) {
            return request(`/posts/${postId}/comments`, {
                method: 'POST',
                body: JSON.stringify({ comment: commentText })
            });
        },
        async delete(commentId) {
            return request(`/comments/${commentId}`, {
                method: 'DELETE'
            });
        }
    },
    follows: {
        async follow(userId) {
            return request(`/follow/${userId}`, {
                method: 'POST'
            });
        },
        async unfollow(userId) {
            return request(`/unfollow/${userId}`, {
                method: 'DELETE'
            });
        },
        async followers(username = '') {
            let endpoint = '/followers';
            if (username) endpoint += `?username=${username}`;
            return request(endpoint);
        },
        async following(username = '') {
            let endpoint = '/following';
            if (username) endpoint += `?username=${username}`;
            return request(endpoint);
        },
        async suggested() {
            return request('/suggested-users');
        }
    },
    search: {
        async users(query) {
            return request(`/search/users?q=${encodeURIComponent(query)}`);
        },
        async posts(query) {
            return request(`/search/posts?q=${encodeURIComponent(query)}`);
        }
    },
    notifications: {
        async list() {
            return request('/notifications');
        },
        async markRead() {
            return request('/notifications/read', {
                method: 'PUT'
            });
        }
    },
    dashboard: {
        async get() {
            return request('/dashboard');
        }
    }
};
