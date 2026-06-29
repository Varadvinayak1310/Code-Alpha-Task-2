/* ==========================================================================
   VibeNet Feed View Controller
   ========================================================================== */

import { api } from '../api.js';
import { createPostCard } from '../components/postCard.js';

export const FeedView = {
    async render(container) {
        container.innerHTML = `
            <div class="feed-layout animate-fade-in">
                <!-- Left Column: Posts List -->
                <div class="feed-posts-column" id="feed-posts-container">
                    <div style="text-align: center; padding: 40px;" class="feed-loader">
                        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 32px; color: var(--primary-color);"></i>
                        <p style="margin-top: 12px; color: var(--text-secondary); font-weight: 500;">Tailoring your vibe...</p>
                    </div>
                </div>

                <!-- Right Column: Suggestions & Profile Summary -->
                <div class="feed-suggestions-column">
                    <div class="suggestions-box" id="suggestions-container">
                        <div class="suggestions-title">Suggestions for you</div>
                        <div class="suggestions-list" id="suggestions-list">
                            <div style="text-align: center; padding: 20px; color: var(--text-tertiary);">
                                <i class="fa-solid fa-circle-notch fa-spin"></i>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        const postsContainer = container.querySelector('#feed-posts-container');
        const suggestionsList = container.querySelector('#suggestions-list');

        // Fetch Posts and Suggestions in parallel
        let page = 1;
        let hasMore = true;

        const loadPosts = async (reset = false) => {
            if (reset) {
                page = 1;
                postsContainer.innerHTML = '';
            }
            
            // Add a temp loader at bottom
            const bottomLoader = document.createElement('div');
            bottomLoader.className = 'bottom-loader';
            bottomLoader.style.textAlign = 'center';
            bottomLoader.style.padding = '20px';
            bottomLoader.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin" style="color: var(--primary-color);"></i>';
            postsContainer.appendChild(bottomLoader);

            try {
                const response = await api.posts.list('', page);
                // Remove loader
                bottomLoader.remove();
                
                const posts = response.results || response; // Support both paginated list and direct list
                
                if (posts.length === 0) {
                    if (page === 1) {
                        postsContainer.innerHTML = `
                            <div style="text-align: center; padding: 80px 20px; background-color: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: var(--radius-lg);">
                                <i class="fa-regular fa-image" style="font-size: 48px; color: var(--text-tertiary); margin-bottom: 16px;"></i>
                                <h3 style="margin-bottom: 8px;">No Posts Yet</h3>
                                <p style="color: var(--text-secondary); font-size: 14px;">Follow some creators or post something yourself to light up the feed!</p>
                            </div>
                        `;
                    }
                    hasMore = false;
                    return;
                }

                // Append posts
                posts.forEach(post => {
                    const postCard = createPostCard(post);
                    postsContainer.appendChild(postCard);
                });

                // Check pagination
                // If the response is paginated (i.e. has 'next' field)
                if (response.next) {
                    page += 1;
                    hasMore = true;
                    // Append Load More Button
                    appendLoadMore();
                } else {
                    hasMore = false;
                }

            } catch (err) {
                console.error("Feed posts fetch error:", err);
                bottomLoader.remove();
                if (page === 1) {
                    postsContainer.innerHTML = `
                        <div style="text-align: center; padding: 40px; color: var(--danger-color); font-weight: 600;">
                            <i class="fa-solid fa-triangle-exclamation" style="font-size: 32px; margin-bottom: 12px;"></i>
                            <p>Failed to load feed. Please try again.</p>
                            <button class="btn btn-secondary" id="retry-feed-btn" style="margin-top: 12px;">Retry</button>
                        </div>
                    `;
                    container.querySelector('#retry-feed-btn').addEventListener('click', () => loadPosts(true));
                }
            }
        };

        const appendLoadMore = () => {
            // Remove existing load more btn if any
            const existingBtn = postsContainer.querySelector('.load-more-btn');
            if (existingBtn) existingBtn.remove();

            const loadMoreBtn = document.createElement('button');
            loadMoreBtn.className = 'btn btn-secondary load-more-btn';
            loadMoreBtn.style.margin = '20px auto';
            loadMoreBtn.style.display = 'block';
            loadMoreBtn.innerText = 'Load More Posts';
            loadMoreBtn.addEventListener('click', () => {
                loadMoreBtn.remove();
                loadPosts();
            });
            postsContainer.appendChild(loadMoreBtn);
        };

        const loadSuggestions = async () => {
            try {
                const suggested = await api.follows.suggested();
                suggestionsList.innerHTML = '';
                
                if (suggested.length === 0) {
                    suggestionsList.innerHTML = '<div style="font-size: 13px; color: var(--text-tertiary); text-align: center; padding: 10px;">No recommendations today.</div>';
                    return;
                }

                suggested.forEach(user => {
                    const avatar = user.profile_image || 'assets/default-avatar.png';
                    const item = document.createElement('div');
                    item.className = 'suggestion-item';
                    item.innerHTML = `
                        <a href="#/profile/${user.username}" class="suggestion-user-info">
                            <img src="${avatar}" alt="${user.username}" class="suggestion-avatar" onerror="this.src='assets/default-avatar.png'">
                            <div style="display: flex; flex-direction: column; overflow: hidden;">
                                <span class="suggestion-username">${user.username}</span>
                                <span class="suggestion-name">${user.full_name}</span>
                            </div>
                        </a>
                        <button class="suggestion-follow-btn" data-id="${user.user_id}">Follow</button>
                    `;

                    // Bind follow button click
                    const followBtn = item.querySelector('.suggestion-follow-btn');
                    followBtn.addEventListener('click', async () => {
                        followBtn.disabled = true;
                        followBtn.innerText = '...';
                        try {
                            await api.follows.follow(user.user_id);
                            followBtn.innerText = 'Following';
                            followBtn.style.color = 'var(--text-tertiary)';
                            window.showToast(`Followed @${user.username}!`, 'success');
                            // Trigger feed reload to fetch posts from this user
                            setTimeout(() => loadPosts(true), 1000);
                        } catch (err) {
                            console.error(err);
                            window.showToast("Could not follow user.", "error");
                            followBtn.innerText = 'Follow';
                            followBtn.disabled = false;
                        }
                    });

                    suggestionsList.appendChild(item);
                });
            } catch (err) {
                console.error("Suggestions error:", err);
                suggestionsList.innerHTML = '<div style="font-size: 13px; color: var(--danger-color); text-align: center; padding: 10px;">Failed to load.</div>';
            }
        };

        // Fire loads
        await Promise.all([
            loadPosts(true),
            loadSuggestions()
        ]);
    }
};
