/* ==========================================================================
   VibeNet Search View Controller
   ========================================================================== */

import { api } from '../api.js';

export const SearchView = {
    async render(container) {
        container.innerHTML = `
            <div class="search-container animate-fade-in">
                <!-- Search Inputs -->
                <div class="search-bar-wrap">
                    <div class="search-input-field">
                        <i class="fa-solid fa-magnifying-glass"></i>
                        <input type="text" id="search-query-input" placeholder="Search users or post captions..." autocomplete="off">
                    </div>
                    <button class="btn btn-primary" id="search-btn">Search</button>
                </div>

                <!-- Tabs -->
                <div class="search-tabs">
                    <button class="search-tab active" id="tab-users">Users</button>
                    <button class="search-tab" id="tab-posts">Posts</button>
                </div>

                <!-- Results -->
                <div class="search-results-box" id="search-results-container">
                    <div style="text-align: center; padding: 40px; color: var(--text-tertiary);">
                        <i class="fa-solid fa-arrow-pointer" style="font-size: 32px; margin-bottom: 12px;"></i>
                        <p>Type above and press enter to search</p>
                    </div>
                </div>
            </div>
        `;

        const queryInput = container.querySelector('#search-query-input');
        const searchBtn = container.querySelector('#search-btn');
        const tabUsers = container.querySelector('#tab-users');
        const tabPosts = container.querySelector('#tab-posts');
        const resultsContainer = container.querySelector('#search-results-container');

        let activeTab = 'users'; // 'users' or 'posts'

        // Tab selection events
        tabUsers.addEventListener('click', () => {
            if (activeTab === 'users') return;
            activeTab = 'users';
            tabUsers.classList.add('active');
            tabPosts.classList.remove('active');
            triggerSearch();
        });

        tabPosts.addEventListener('click', () => {
            if (activeTab === 'posts') return;
            activeTab = 'posts';
            tabPosts.classList.add('active');
            tabUsers.classList.remove('active');
            triggerSearch();
        });

        // Trigger search on submit/enter key
        queryInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') triggerSearch();
        });

        searchBtn.addEventListener('click', triggerSearch);

        async function triggerSearch() {
            const query = queryInput.value.trim();
            if (!query) {
                resultsContainer.innerHTML = `
                    <div style="text-align: center; padding: 40px; color: var(--text-tertiary);">
                        <i class="fa-solid fa-arrow-pointer" style="font-size: 32px; margin-bottom: 12px;"></i>
                        <p>Type above and press enter to search</p>
                    </div>
                `;
                return;
            }

            resultsContainer.innerHTML = `
                <div style="text-align: center; padding: 40px;">
                    <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 32px; color: var(--primary-color);"></i>
                </div>
            `;

            try {
                if (activeTab === 'users') {
                    await searchUsers(query);
                } else {
                    await searchPosts(query);
                }
            } catch (err) {
                console.error(err);
                resultsContainer.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--danger-color);">Error executing search. Please try again.</div>`;
            }
        }

        async function searchUsers(query) {
            const users = await api.search.users(query);
            resultsContainer.innerHTML = '';

            if (users.length === 0) {
                resultsContainer.innerHTML = `
                    <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        <i class="fa-solid fa-user-xmark" style="font-size: 36px; margin-bottom: 12px; color: var(--text-tertiary);"></i>
                        <p>No users matching "${escapeHtml(query)}"</p>
                    </div>
                `;
                return;
            }

            const list = document.createElement('div');
            list.className = 'follower-list-modal';
            list.style.padding = '0';

            users.forEach(user => {
                const avatar = user.profile_image || 'assets/default-avatar.png';
                const item = document.createElement('div');
                item.className = 'suggestion-item';
                item.style.padding = '10px 0';
                item.style.borderBottom = '1px solid var(--border-color)';
                
                item.innerHTML = `
                    <a href="#/profile/${user.username}" class="suggestion-user-info">
                        <img src="${avatar}" alt="${user.username}" class="suggestion-avatar" onerror="this.src='assets/default-avatar.png'">
                        <div style="display: flex; flex-direction: column; overflow: hidden;">
                            <span class="suggestion-username">${user.username}</span>
                            <span class="suggestion-name">${user.full_name}</span>
                        </div>
                    </a>
                    <button class="suggestion-follow-btn" data-id="${user.user_id}">
                        ${user.is_following ? 'Unfollow' : 'Follow'}
                    </button>
                `;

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

                list.appendChild(item);
            });

            resultsContainer.appendChild(list);
        }

        async function searchPosts(query) {
            const posts = await api.search.posts(query);
            resultsContainer.innerHTML = '';

            if (posts.length === 0) {
                resultsContainer.innerHTML = `
                    <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
                        <i class="fa-regular fa-image" style="font-size: 36px; margin-bottom: 12px; color: var(--text-tertiary);"></i>
                        <p>No posts matching caption "${escapeHtml(query)}"</p>
                    </div>
                `;
                return;
            }

            const grid = document.createElement('div');
            grid.className = 'profile-posts-grid';

            posts.forEach(post => {
                const gridItem = document.createElement('a');
                gridItem.href = `#/post/${post.id}`;
                gridItem.className = 'grid-post-item';
                gridItem.innerHTML = `
                    <img src="${post.image}" alt="Post thumbnail" class="grid-post-image" loading="lazy">
                    <div class="grid-post-overlay">
                        <span><i class="fa-solid fa-heart"></i> ${post.likes_count}</span>
                        <span><i class="fa-solid fa-comment"></i> ${post.comments_count}</span>
                    </div>
                `;
                grid.appendChild(gridItem);
            });

            resultsContainer.appendChild(grid);
        }
    }
};

// Helper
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
