/* ==========================================================================
   VibeNet Notifications View Controller
   ========================================================================== */

import { api } from '../api.js';

export const NotificationsView = {
    async render(container) {
        container.innerHTML = `
            <div class="view-card animate-fade-in">
                <div class="notif-card">
                    <div class="notif-card-header">
                        <h2 class="notif-card-title">Notifications</h2>
                        <button class="btn btn-secondary" id="mark-all-read-btn" style="padding: 6px 12px; font-size: 13px;">
                            <i class="fa-solid fa-check-double"></i> Mark all as read
                        </button>
                    </div>
                    
                    <div class="notif-list" id="notifications-list-container">
                        <div style="text-align: center; padding: 40px;">
                            <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 32px; color: var(--primary-color);"></i>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const listContainer = container.querySelector('#notifications-list-container');
        const markReadBtn = container.querySelector('#mark-all-read-btn');

        const loadNotifications = async () => {
            try {
                const notifications = await api.notifications.list();
                listContainer.innerHTML = '';
                
                let unreadCount = 0;

                if (notifications.length === 0) {
                    listContainer.innerHTML = `
                        <div style="text-align: center; padding: 40px 20px; color: var(--text-secondary);">
                            <i class="fa-regular fa-bell-slash" style="font-size: 40px; margin-bottom: 12px; color: var(--text-tertiary);"></i>
                            <p style="font-weight: 500;">All quiet for now!</p>
                        </div>
                    `;
                    markReadBtn.classList.add('hidden');
                    return;
                }

                notifications.forEach(notif => {
                    const initialAvatar = notif.sender.profile_image || 'assets/default-avatar.png';
                    const isUnread = !notif.is_read;
                    if (isUnread) unreadCount++;

                    const item = document.createElement('div');
                    item.className = `notif-item ${isUnread ? 'unread' : ''}`;
                    
                    // Format message based on type
                    let message = '';
                    if (notif.notification_type === 'follow') {
                        message = 'started following you.';
                    } else if (notif.notification_type === 'like') {
                        message = 'liked your post.';
                    } else if (notif.notification_type === 'comment') {
                        message = 'commented on your post.';
                    }

                    item.innerHTML = `
                        <a href="#/profile/${notif.sender.username}">
                            <img src="${initialAvatar}" alt="${notif.sender.username}" class="notif-avatar" onerror="this.src='assets/default-avatar.png'">
                        </a>
                        <div class="notif-text-wrap">
                            <div>
                                <a href="#/profile/${notif.sender.username}" class="notif-sender">${notif.sender.username}</a>
                                <span>${message}</span>
                            </div>
                            <div class="notif-time">${formatTimeAgo(new Date(notif.created_at))}</div>
                        </div>
                        ${notif.post_id ? `
                            <a href="#/post/${notif.post_id}">
                                <div style="width: 40px; height: 40px; background-color: var(--bg-tertiary); border-radius: var(--radius-sm); overflow: hidden;">
                                    <i class="fa-solid fa-image" style="display: flex; align-items: center; justify-content: center; height: 100%; color: var(--text-tertiary); font-size: 14px;"></i>
                                </div>
                            </a>
                        ` : ''}
                    `;
                    
                    listContainer.appendChild(item);
                });

                if (unreadCount === 0) {
                    markReadBtn.classList.add('hidden');
                } else {
                    markReadBtn.classList.remove('hidden');
                }

                // Update navbar badges if needed
                updateGlobalBadges(unreadCount);

            } catch (err) {
                console.error("Notifications fetch error:", err);
                listContainer.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--danger-color);">Could not fetch notifications.</div>`;
            }
        };

        // Mark all as read click event
        markReadBtn.addEventListener('click', async () => {
            markReadBtn.disabled = true;
            markReadBtn.innerText = 'Marking...';
            try {
                await api.notifications.markRead();
                window.showToast("All notifications marked as read.", "success");
                await loadNotifications();
            } catch (err) {
                console.error(err);
                window.showToast("Failed to mark notifications as read.", "error");
            } finally {
                markReadBtn.disabled = false;
                markReadBtn.innerHTML = '<i class="fa-solid fa-check-double"></i> Mark all as read';
            }
        });

        // Fire load
        await loadNotifications();
    }
};

// Update global layout badges
function updateGlobalBadges(count) {
    const desktopBadge = document.getElementById('notif-badge');
    const mobileBadge = document.getElementById('notif-badge-mobile');

    if (count > 0) {
        if (desktopBadge) {
            desktopBadge.innerText = count;
            desktopBadge.classList.remove('hidden');
        }
        if (mobileBadge) {
            mobileBadge.innerText = count;
            mobileBadge.classList.remove('hidden');
        }
    } else {
        if (desktopBadge) desktopBadge.classList.add('hidden');
        if (mobileBadge) mobileBadge.classList.add('hidden');
    }
}

// Time formatter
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
