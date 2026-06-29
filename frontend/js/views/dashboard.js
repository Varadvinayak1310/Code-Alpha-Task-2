/* ==========================================================================
   VibeNet Dashboard View Controller
   ========================================================================== */

import { api } from '../api.js';

export const DashboardView = {
    async render(container) {
        container.innerHTML = `
            <div class="dashboard-container animate-fade-in">
                <h2 style="margin-bottom: 24px;">Dashboard Analytics</h2>
                
                <!-- Stats Grid -->
                <div class="dashboard-grid" id="dashboard-stats-grid">
                    <div class="stat-card" style="grid-column: span 4; justify-content: center;">
                        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 24px; color: var(--primary-color);"></i>
                    </div>
                </div>

                <!-- Sections Grid -->
                <div class="dashboard-sections">
                    <div class="activity-card">
                        <div class="activity-card-title">
                            <i class="fa-solid fa-clock-rotate-left" style="color: var(--primary-color);"></i>
                            <span>Recent Activities</span>
                        </div>
                        <div class="activity-timeline" id="dashboard-activity-timeline">
                            <div style="text-align: center; padding: 20px; color: var(--text-tertiary);">
                                <i class="fa-solid fa-circle-notch fa-spin"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const statsGrid = container.querySelector('#dashboard-stats-grid');
        const timeline = container.querySelector('#dashboard-activity-timeline');

        try {
            const data = await api.dashboard.get();

            // Populate Stats Cards
            statsGrid.innerHTML = `
                <!-- Total Posts -->
                <div class="stat-card">
                    <div class="stat-icon"><i class="fa-regular fa-image"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${data.total_posts}</span>
                        <span class="stat-label">Total Posts</span>
                    </div>
                </div>
                
                <!-- Followers -->
                <div class="stat-card">
                    <div class="stat-icon"><i class="fa-solid fa-users"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${data.followers_count}</span>
                        <span class="stat-label">Followers</span>
                    </div>
                </div>
                
                <!-- Following -->
                <div class="stat-card">
                    <div class="stat-icon"><i class="fa-solid fa-user-plus"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${data.following_count}</span>
                        <span class="stat-label">Following</span>
                    </div>
                </div>
                
                <!-- Likes Received -->
                <div class="stat-card">
                    <div class="stat-icon"><i class="fa-solid fa-heart"></i></div>
                    <div class="stat-info">
                        <span class="stat-value">${data.likes_received}</span>
                        <span class="stat-label">Likes Received</span>
                    </div>
                </div>
            `;

            // Populate Recent Activities
            timeline.innerHTML = '';
            
            const activities = data.recent_activities || [];
            if (activities.length === 0) {
                timeline.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--text-tertiary); font-size: 13px;">No recent activities to show. Your timeline is clear!</div>`;
                return;
            }

            activities.forEach(act => {
                const avatar = act.sender_profile_image || 'assets/default-avatar.png';
                const timeStr = formatTimeAgo(new Date(act.created_at));
                
                let text = '';
                let iconClass = '';
                if (act.type === 'like') {
                    text = 'liked your post.';
                    iconClass = 'fa-solid fa-heart';
                } else if (act.type === 'comment') {
                    text = 'commented on your post.';
                    iconClass = 'fa-solid fa-comment';
                } else if (act.type === 'follow') {
                    text = 'started following you.';
                    iconClass = 'fa-solid fa-user-plus';
                }

                const item = document.createElement('div');
                item.className = 'activity-item animate-fade-in';
                item.innerHTML = `
                    <img src="${avatar}" alt="${act.sender_username}" class="activity-avatar" onerror="this.src='assets/default-avatar.png'">
                    <div class="activity-content">
                        <div>
                            <strong style="color: var(--text-primary);">@${act.sender_username}</strong> 
                            <span style="color: var(--text-secondary);">${text}</span>
                        </div>
                        <div class="activity-time">
                            <i class="${iconClass}" style="margin-right: 4px; font-size: 10px; color: var(--primary-color);"></i>
                            <span>${timeStr}</span>
                        </div>
                    </div>
                    ${act.post_id ? `
                        <a href="#/post/${act.post_id}">
                            <div style="font-size: 11px; padding: 4px 8px; border-radius: var(--radius-sm); border: 1px solid var(--border-color); background-color: var(--bg-primary); cursor: pointer;">
                                View
                            </div>
                        </a>
                    ` : ''}
                `;
                timeline.appendChild(item);
            });

        } catch (err) {
            console.error("Dashboard fetch error:", err);
            statsGrid.innerHTML = `<div style="grid-column: span 4; text-align: center; padding: 20px; color: var(--danger-color);">Failed to load statistics.</div>`;
            timeline.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--danger-color);">Failed to load activities.</div>`;
        }
    }
};

// Helper Time Formatter
function formatTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = Math.floor(seconds / 31536000);

    if (interval >= 1) return interval + "y ago";
    interval = Math.floor(seconds / 2592000);
    if (interval >= 1) return interval + "mo ago";
    interval = Math.floor(seconds / 86400);
    if (interval >= 1) return interval + "d ago";
    interval = Math.floor(seconds / 3600);
    if (interval >= 1) return interval + "h ago";
    interval = Math.floor(seconds / 60);
    if (interval >= 1) return interval + "m ago";
    return "just now";
}
