/* ==========================================================================
   VibeNet Profile View Controller
   ========================================================================== */

import { api, TokenManager } from '../api.js';

export const ProfileView = {
    async render(container, username = '') {
        const currentUser = TokenManager.getUser();
        const targetUsername = typeof username === 'string' && username ? username : (currentUser ? currentUser.username : '');
        
        if (!targetUsername) {
            container.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--danger-color);">Not logged in.</div>`;
            return;
        }

        container.innerHTML = `
            <div class="profile-layout animate-fade-in">
                <!-- Profile Header -->
                <div class="profile-header-section" id="profile-header-container">
                    <div style="grid-column: span 2; text-align: center; padding: 40px;">
                        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 32px; color: var(--primary-color);"></i>
                    </div>
                </div>

                <!-- User Posts Grid -->
                <div class="profile-posts-grid" id="profile-posts-grid-container">
                    <!-- Loaded dynamically -->
                </div>
            </div>
        `;

        const headerContainer = container.querySelector('#profile-header-container');
        const gridContainer = container.querySelector('#profile-posts-grid-container');

        try {
            // Fetch User Details
            const userDetails = await api.profile.getByUsername(targetUsername);
            const isSelf = currentUser && currentUser.id === userDetails.id;
            const avatar = userDetails.profile_image || 'assets/default-avatar.png';

            headerContainer.innerHTML = `
                <div class="profile-avatar-container">
                    <img src="${avatar}" alt="${userDetails.username}" class="profile-avatar-img" onerror="this.src='assets/default-avatar.png'">
                </div>
                <div class="profile-info">
                    <div class="profile-username-row">
                        <span class="profile-name-title">${userDetails.username}</span>
                        ${isSelf ? `
                            <a href="#/edit-profile" class="btn btn-secondary" style="padding: 6px 16px; font-size: 14px;">Edit Profile</a>
                        ` : `
                            <button class="btn ${userDetails.is_following ? 'btn-secondary' : 'btn-primary'}" id="profile-follow-btn" style="padding: 6px 16px; font-size: 14px;">
                                ${userDetails.is_following ? 'Following' : 'Follow'}
                            </button>
                        `}
                    </div>
                    
                    <div class="profile-stats-row">
                        <span class="profile-stat-item"><span class="profile-stat-count">${userDetails.posts_count}</span> posts</span>
                        <span class="profile-stat-item profile-stat-clickable" id="view-followers-trigger">
                            <span class="profile-stat-count" id="header-followers-count">${userDetails.followers_count}</span> followers
                        </span>
                        <span class="profile-stat-item profile-stat-clickable" id="view-following-trigger">
                            <span class="profile-stat-count" id="header-following-count">${userDetails.following_count}</span> following
                        </span>
                    </div>
                    
                    <div class="profile-bio-box">
                        <div class="profile-full-name">${userDetails.full_name}</div>
                        <div class="profile-bio-text">${escapeHtml(userDetails.bio)}</div>
                    </div>
                </div>
            `;

            // Bind follow button click (if not self)
            if (!isSelf) {
                const followBtn = headerContainer.querySelector('#profile-follow-btn');
                const followersCountSpan = headerContainer.querySelector('#header-followers-count');
                let count = userDetails.followers_count;
                let activeFollowing = userDetails.is_following;

                followBtn.addEventListener('click', async () => {
                    followBtn.disabled = true;
                    try {
                        if (activeFollowing) {
                            await api.follows.unfollow(userDetails.id);
                            activeFollowing = false;
                            count = Math.max(0, count - 1);
                            followBtn.innerText = 'Follow';
                            followBtn.className = 'btn btn-primary';
                        } else {
                            await api.follows.follow(userDetails.id);
                            activeFollowing = true;
                            count += 1;
                            followBtn.innerText = 'Following';
                            followBtn.className = 'btn btn-secondary';
                        }
                        followersCountSpan.innerText = count;
                    } catch (err) {
                        console.error(err);
                        window.showToast("Could not modify follow status.", "error");
                    } finally {
                        followBtn.disabled = false;
                    }
                });
            }

            // Bind Followers and Following Modal Actions
            headerContainer.querySelector('#view-followers-trigger').addEventListener('click', () => openFollowersModal(userDetails.username, 'followers'));
            headerContainer.querySelector('#view-following-trigger').addEventListener('click', () => openFollowersModal(userDetails.username, 'following'));

            // Fetch and render user's posts grid
            const postsResponse = await api.posts.list(userDetails.username);
            const posts = postsResponse.results || postsResponse;
            gridContainer.innerHTML = '';

            if (posts.length === 0) {
                gridContainer.style.display = 'block';
                gridContainer.innerHTML = `
                    <div style="text-align: center; padding: 60px 20px; color: var(--text-secondary); width: 100%;">
                        <i class="fa-solid fa-camera" style="font-size: 40px; margin-bottom: 12px; color: var(--text-tertiary);"></i>
                        <h3>No Posts Yet</h3>
                    </div>
                `;
                return;
            }

            posts.forEach(post => {
                const gridItem = document.createElement('a');
                gridItem.href = `#/post/${post.id}`;
                gridItem.className = 'grid-post-item';
                gridItem.innerHTML = `
                    <img src="${post.image}" alt="User post" class="grid-post-image" loading="lazy">
                    <div class="grid-post-overlay">
                        <span><i class="fa-solid fa-heart"></i> ${post.likes_count}</span>
                        <span><i class="fa-solid fa-comment"></i> ${post.comments_count}</span>
                    </div>
                `;
                gridContainer.appendChild(gridItem);
            });

        } catch (err) {
            console.error("Profile view error:", err);
            container.innerHTML = `
                <div style="text-align: center; padding: 40px; color: var(--danger-color); font-weight: 600;">
                    <i class="fa-solid fa-triangle-exclamation" style="font-size: 32px; margin-bottom: 12px;"></i>
                    <p>Failed to load profile. User may not exist.</p>
                    <a href="#/" class="btn btn-primary" style="margin-top: 16px; display: inline-flex;">Go Home</a>
                </div>
            `;
        }
    }
};

// Open followers/following list modal
async function openFollowersModal(username, type) {
    const title = type === 'followers' ? 'Followers' : 'Following';
    const globalModal = document.getElementById('global-modal');
    const modalContent = document.getElementById('global-modal-content');
    
    // Set loading structure
    modalContent.innerHTML = `
        <div class="modal-header">
            <h3>${title}</h3>
            <button class="modal-close" id="close-global-modal"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="follower-list-modal" id="modal-users-list">
            <div style="text-align: center; padding: 20px; color: var(--text-tertiary);">
                <i class="fa-solid fa-circle-notch fa-spin"></i>
            </div>
        </div>
    `;
    
    globalModal.classList.remove('hidden');

    // Bind close
    const closeBtn = modalContent.querySelector('#close-global-modal');
    closeBtn.addEventListener('click', () => globalModal.classList.add('hidden'));

    const listDiv = modalContent.querySelector('#modal-users-list');

    try {
        let users = [];
        if (type === 'followers') {
            users = await api.follows.followers(username);
        } else {
            users = await api.follows.following(username);
        }

        listDiv.innerHTML = '';

        if (users.length === 0) {
            listDiv.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--text-tertiary); font-size: 14px;">No users found.</div>`;
            return;
        }

        users.forEach(user => {
            const avatar = user.profile_image || 'assets/default-avatar.png';
            const currentUser = TokenManager.getUser();
            const isSelf = currentUser && currentUser.id === user.user_id;

            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.style.padding = '8px 0';
            item.innerHTML = `
                <a href="#/profile/${user.username}" class="suggestion-user-info" onclick="document.getElementById('global-modal').classList.add('hidden')">
                    <img src="${avatar}" alt="${user.username}" class="suggestion-avatar" onerror="this.src='assets/default-avatar.png'">
                    <div style="display: flex; flex-direction: column; overflow: hidden;">
                        <span class="suggestion-username">${user.username}</span>
                        <span class="suggestion-name">${user.full_name}</span>
                    </div>
                </a>
                ${isSelf ? '' : `
                    <button class="suggestion-follow-btn" data-id="${user.user_id}">
                        ${user.is_following ? 'Unfollow' : 'Follow'}
                    </button>
                `}
            `;

            if (!isSelf) {
                const followBtn = item.querySelector('.suggestion-follow-btn');
                let currentlyFollowing = user.is_following;

                followBtn.addEventListener('click', async () => {
                    followBtn.disabled = true;
                    try {
                        if (currentlyFollowing) {
                            await api.follows.unfollow(user.user_id);
                            currentlyFollowing = false;
                            followBtn.innerText = 'Follow';
                            window.showToast(`Unfollowed @${user.username}`, 'success');
                        } else {
                            await api.follows.follow(user.user_id);
                            currentlyFollowing = true;
                            followBtn.innerText = 'Unfollow';
                            window.showToast(`Followed @${user.username}`, 'success');
                        }
                    } catch (err) {
                        console.error(err);
                        window.showToast("Could not modify follow status.", "error");
                    } finally {
                        followBtn.disabled = false;
                    }
                });
            }

            listDiv.appendChild(item);
        });

    } catch (err) {
        console.error(err);
        listDiv.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--danger-color); font-size: 14px;">Failed to load list.</div>`;
    }
}

// Escaping logic
function escapeHtml(text) {
    if (!text) return '';
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}
