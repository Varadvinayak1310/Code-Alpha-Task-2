/* ==========================================================================
   VibeNet SPA Main Orchestrator
   ========================================================================== */

import { api, TokenManager } from './api.js';
import { AuthView } from './views/auth.js';
import { FeedView } from './views/feed.js';
import { ProfileView } from './views/profile.js';
import { EditProfileView } from './views/editProfile.js';
import { PostDetailView } from './views/postDetail.js';
import { NotificationsView } from './views/notifications.js';
import { DashboardView } from './views/dashboard.js';
import { SearchView } from './views/search.js';

// Router Definitions
const routes = {
    '/': { view: FeedView, auth: true, menu: 'feed' },
    '/login': { view: AuthView, auth: false, action: 'login' },
    '/register': { view: AuthView, auth: false, action: 'register' },
    '/profile': { view: ProfileView, auth: true, menu: 'profile' },
    '/profile/:username': { view: ProfileView, auth: true, menu: 'profile' },
    '/edit-profile': { view: EditProfileView, auth: true },
    '/post/:id': { view: PostDetailView, auth: true },
    '/notifications': { view: NotificationsView, auth: true, menu: 'notifications' },
    '/dashboard': { view: DashboardView, auth: true, menu: 'dashboard' },
    '/search': { view: SearchView, auth: true, menu: 'search' }
};

// Elements cache
const appContainer = document.getElementById('app-container');
const authContainer = document.getElementById('auth-container');
const appView = document.getElementById('app');
const themeToggleBtn = document.getElementById('theme-toggle');
const themeToggleMobile = document.getElementById('theme-toggle-mobile');
const logoutBtn = document.getElementById('logout-btn');

// Toast Notification System
window.showToast = function(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'fa-circle-info';
    if (type === 'success') icon = 'fa-circle-check';
    if (type === 'error') icon = 'fa-triangle-exclamation';

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);
    
    // Auto-remove toast
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
};

// Global Loader Overlay Toggle
window.showSpinner = function(show) {
    const spinner = document.getElementById('loading-spinner');
    if (show) {
        spinner.classList.remove('hidden');
    } else {
        spinner.classList.add('hidden');
    }
};

// Hash Parser helper (extracts parameters like /profile/:username -> username)
function parseHash(hash) {
    const path = hash.replace(/^#/, '') || '/';
    
    // Exact match
    if (routes[path]) {
        return { route: routes[path], params: {} };
    }

    // Dynamic match
    for (const pattern in routes) {
        if (!pattern.includes(':')) continue;
        
        const patternParts = pattern.split('/');
        const pathParts = path.split('/');
        
        if (patternParts.length !== pathParts.length) continue;
        
        const params = {};
        let isMatch = true;
        
        for (let i = 0; i < patternParts.length; i++) {
            if (patternParts[i].startsWith(':')) {
                const paramName = patternParts[i].slice(1);
                params[paramName] = pathParts[i];
            } else if (patternParts[i] !== pathParts[i]) {
                isMatch = false;
                break;
            }
        }
        
        if (isMatch) {
            return { route: routes[pattern], params };
        }
    }

    return { route: null, params: {} };
}

// Global router handler
async function handleRoute() {
    const hash = window.location.hash;
    const { route, params } = parseHash(hash);

    // Fallback if route does not exist
    if (!route) {
        window.location.hash = '#/';
        return;
    }

    // Guard Authentication
    const authenticated = TokenManager.isAuthenticated();
    if (route.auth && !authenticated) {
        window.location.hash = '#/login';
        return;
    }
    if (!route.auth && authenticated) {
        window.location.hash = '#/';
        return;
    }

    // Update screen layouts (Toggle dashboard sidebar layout vs login shell)
    if (route.auth) {
        authContainer.classList.add('hidden');
        authContainer.innerHTML = '';
        appContainer.classList.remove('hidden');
        
        // Update user visual avatars in layout
        const user = TokenManager.getUser();
        if (user) {
            const avatarUrl = user.profile_image || 'assets/default-avatar.png';
            document.getElementById('nav-profile-pic').src = avatarUrl;
            document.getElementById('mobile-nav-profile-pic').src = avatarUrl;
        }

        // Fetch unread notification counts to light up layout badges
        checkUnreadNotifications();
    } else {
        appContainer.classList.add('hidden');
        authContainer.classList.remove('hidden');
    }

    // Render corresponding View
    window.showSpinner(true);
    try {
        if (!route.auth) {
            // Render Auth Form (Login or Register)
            if (route.action === 'login') {
                route.view.renderLogin(authContainer, navigateTo);
            } else {
                route.view.renderRegister(authContainer, navigateTo);
            }
        } else {
            // Render SPA Dashboard View
            highlightNavigation(route.menu);
            
            // Execute view render based on parameters
            if (params.username) {
                await route.view.render(appView, params.username);
            } else if (params.id) {
                await route.view.render(appView, params.id);
            } else {
                await route.view.render(appView, navigateTo);
            }
        }
    } catch (err) {
        console.error("Routing error:", err);
    } finally {
        window.showSpinner(false);
    }
}

// Redirect helper
function navigateTo(path) {
    window.location.hash = `#${path.startsWith('/') ? path : '/' + path}`;
}

// Highlight menu item in both Sidebar and Mobile Bottom Bar
function highlightNavigation(menuName) {
    // Clear old active classes
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.mobile-nav-item').forEach(el => el.classList.remove('active'));

    if (!menuName) return;

    // Highlight desktop link
    const desktopLink = document.getElementById(`nav-${menuName}`);
    if (desktopLink) desktopLink.classList.add('active');

    // Highlight mobile link
    const mobileLink = document.getElementById(`mobile-nav-${menuName}`);
    if (mobileLink) mobileLink.classList.add('active');
}

// Helper: Query unread notification badge state
async function checkUnreadNotifications() {
    try {
        const notifs = await api.notifications.list();
        const unreadCount = notifs.filter(n => !n.is_read).length;
        
        const desktopBadge = document.getElementById('notif-badge');
        const mobileBadge = document.getElementById('notif-badge-mobile');
        
        if (unreadCount > 0) {
            if (desktopBadge) {
                desktopBadge.innerText = unreadCount;
                desktopBadge.classList.remove('hidden');
            }
            if (mobileBadge) {
                mobileBadge.innerText = unreadCount;
                mobileBadge.classList.remove('hidden');
            }
        } else {
            if (desktopBadge) desktopBadge.classList.add('hidden');
            if (mobileBadge) mobileBadge.classList.add('hidden');
        }
    } catch (err) {
        // Fail silently to avoid breaking page render
        console.warn("Unread notif badge fetch failed:", err);
    }
}

// Light & Dark Mode Toggle logic
function initTheme() {
    const savedTheme = localStorage.getItem('vibenet_theme') || 'light-mode';
    document.body.className = savedTheme;
    updateThemeToggleIcons(savedTheme);

    const toggleHandler = () => {
        const currentTheme = document.body.className;
        const newTheme = currentTheme === 'dark-mode' ? 'light-mode' : 'dark-mode';
        document.body.className = newTheme;
        localStorage.setItem('vibenet_theme', newTheme);
        updateThemeToggleIcons(newTheme);
        window.showToast(`Switched to ${newTheme === 'dark-mode' ? 'Dark' : 'Light'} Mode`, 'info');
    };

    if (themeToggleBtn) themeToggleBtn.addEventListener('click', toggleHandler);
    if (themeToggleMobile) themeToggleMobile.addEventListener('click', toggleHandler);
}

function updateThemeToggleIcons(theme) {
    const icon = theme === 'dark-mode' ? 'fa-sun' : 'fa-moon';
    const label = theme === 'dark-mode' ? 'Light Mode' : 'Dark Mode';

    if (themeToggleBtn) {
        themeToggleBtn.querySelector('i').className = `fa-solid ${icon}`;
        themeToggleBtn.querySelector('span').innerText = label;
    }
    if (themeToggleMobile) {
        themeToggleMobile.querySelector('i').className = `fa-solid ${icon}`;
    }
}

// Logout Listener
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        window.showSpinner(true);
        try {
            await api.auth.logout();
            window.showToast("Logged out successfully.", "success");
            navigateTo('/login');
        } catch (err) {
            console.error(err);
            TokenManager.clear();
            navigateTo('/login');
        } finally {
            window.showSpinner(false);
        }
    });
}

// ==========================================================================
// Create Post Modal Controls
// ==========================================================================
const createPostModal = document.getElementById('create-post-modal');
const openModalBtn = document.getElementById('nav-create-post-btn');
const openModalMobile = document.getElementById('mobile-nav-create');
const closeModalBtn = document.getElementById('close-create-post');
const overlay = document.getElementById('create-post-overlay');
const uploadArea = document.getElementById('image-upload-area');
const fileInput = document.getElementById('post-image-input');
const selectImageBtn = document.getElementById('select-image-btn');
const previewContainer = document.getElementById('image-preview-container');
const imagePreview = document.getElementById('image-preview');
const removePreviewBtn = document.getElementById('remove-preview-btn');
const createPostForm = document.getElementById('create-post-form');
const postCaptionInput = document.getElementById('post-caption-input');
const submitPostBtn = document.getElementById('submit-post-btn');

function showCreateModal(show) {
    if (show) {
        createPostModal.classList.remove('hidden');
    } else {
        createPostModal.classList.add('hidden');
        resetCreatePostForm();
    }
}

function resetCreatePostForm() {
    createPostForm.reset();
    previewContainer.classList.add('hidden');
    imagePreview.src = '';
    fileInput.value = '';
    // Show upload instructions
    uploadArea.querySelector('i').classList.remove('hidden');
    uploadArea.querySelector('p').classList.remove('hidden');
    selectImageBtn.classList.remove('hidden');
}

if (openModalBtn) openModalBtn.addEventListener('click', () => showCreateModal(true));
if (openModalMobile) openModalMobile.addEventListener('click', () => showCreateModal(true));
if (closeModalBtn) closeModalBtn.addEventListener('click', () => showCreateModal(false));
if (overlay) overlay.addEventListener('click', () => showCreateModal(false));

// Image Picker mappings inside modal
if (uploadArea) {
    uploadArea.addEventListener('click', (e) => {
        if (e.target === fileInput || e.target.closest('#image-preview-container')) return;
        fileInput.click();
    });
}
if (selectImageBtn) selectImageBtn.addEventListener('click', () => fileInput.click());

if (fileInput) {
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                imagePreview.src = event.target.result;
                previewContainer.classList.remove('hidden');
                
                // Hide default upload area labels
                uploadArea.querySelector('i').classList.add('hidden');
                uploadArea.querySelector('p').classList.add('hidden');
                selectImageBtn.classList.add('hidden');
            };
            reader.readAsDataURL(file);
        }
    });
}

if (removePreviewBtn) {
    removePreviewBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetCreatePostForm();
    });
}

// Submit Create Post form
if (createPostForm) {
    createPostForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const file = fileInput.files[0];
        const caption = postCaptionInput.value.trim();

        if (!file) {
            window.showToast("Please select an image file to share.", "error");
            return;
        }

        submitPostBtn.disabled = true;
        submitPostBtn.innerText = 'Sharing...';
        window.showSpinner(true);

        try {
            await api.posts.create(file, caption);
            window.showToast("Post shared successfully!", "success");
            showCreateModal(false);
            
            // Reload feed page if current view is home feed
            if (window.location.hash === '#/' || window.location.hash === '') {
                handleRoute();
            } else {
                navigateTo('/');
            }
        } catch (err) {
            console.error(err);
            window.showToast("Failed to share post. Try a smaller file.", "error");
        } finally {
            submitPostBtn.disabled = false;
            submitPostBtn.innerText = 'Share Post';
            window.showSpinner(false);
        }
    });
}

// Router Event Listeners
window.addEventListener('hashchange', handleRoute);
window.addEventListener('load', () => {
    initTheme();
    handleRoute();
});
