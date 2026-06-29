/* ==========================================================================
   VibeNet Post Card Component
   ========================================================================== */

import { api, TokenManager } from '../api.js';

export function createPostCard(post, onPostDeleted = null) {
    const card = document.createElement('article');
    card.className = 'post-card animate-fade-in';
    card.dataset.id = post.id;

    const currentUser = TokenManager.getUser();
    const isOwner = currentUser && currentUser.id === post.user.id;
    const initialAvatar = post.user.profile_image || 'assets/default-avatar.png';
    const isLiked = post.is_liked;

    // Format Timestamp
    const postDate = new Date(post.created_at);
    const timeFormatted = formatTimeAgo(postDate);

    card.innerHTML = `
        <div class="post-header">
            <a href="#/profile/${post.user.username}" class="post-author">
                <img src="${initialAvatar}" alt="${post.user.username}" class="post-avatar" onerror="this.src='assets/default-avatar.png'">
                <div style="display: flex; flex-direction: column;">
                    <span class="post-username">${post.user.username}</span>
                    <span class="post-timestamp">${timeFormatted}</span>
                </div>
            </a>
            ${isOwner ? `
                <button class="delete-post-btn" title="Delete Post"><i class="fa-solid fa-trash-can"></i></button>
            ` : ''}
        </div>
        
        <div class="post-image-container">
            <img src="${post.image}" alt="Post image" class="post-image" loading="lazy">
        </div>
        
        <div class="post-actions">
            <button class="post-action-btn like-btn ${isLiked ? 'liked' : ''}" title="${isLiked ? 'Unlike' : 'Like'}">
                <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
            </button>
            <a href="#/post/${post.id}" class="post-action-btn comment-btn" title="Comment">
                <i class="fa-regular fa-comment"></i>
            </a>
        </div>
        
        <div class="post-likes-count">${post.likes_count} likes</div>
        
        <div class="post-details">
            <div class="post-caption">
                <a href="#/profile/${post.user.username}" class="post-author-name">${post.user.username}</a>
                <span>${escapeHtml(post.caption)}</span>
            </div>
            
            ${post.comments_count > 0 ? `
                <a href="#/post/${post.id}" class="view-comments-link">View all ${post.comments_count} comments</a>
            ` : `
                <a href="#/post/${post.id}" class="view-comments-link">Write a comment...</a>
            `}
        </div>
    `;

    // Bind Like Button Event
    const likeBtn = card.querySelector('.like-btn');
    const likesCountDiv = card.querySelector('.post-likes-count');
    let currentLikes = post.likes_count;
    let currentlyLiked = isLiked;

    likeBtn.addEventListener('click', async () => {
        likeBtn.disabled = true;
        try {
            if (currentlyLiked) {
                // Unlike
                await api.likes.unlike(post.id);
                currentlyLiked = false;
                currentLikes = Math.max(0, currentLikes - 1);
                likeBtn.classList.remove('liked');
                likeBtn.querySelector('i').className = 'fa-regular fa-heart';
                likeBtn.setAttribute('title', 'Like');
            } else {
                // Like
                await api.likes.like(post.id);
                currentlyLiked = true;
                currentLikes += 1;
                likeBtn.classList.add('liked');
                likeBtn.querySelector('i').className = 'fa-solid fa-heart';
                likeBtn.setAttribute('title', 'Unlike');
            }
            likesCountDiv.innerText = `${currentLikes} likes`;
        } catch (err) {
            console.error("Like error:", err);
            window.showToast("Could not process like.", "error");
        } finally {
            likeBtn.disabled = false;
        }
    });

    // Bind Delete Button Event (If Owner)
    if (isOwner) {
        const deleteBtn = card.querySelector('.delete-post-btn');
        deleteBtn.addEventListener('click', async () => {
            if (confirm("Are you sure you want to delete this post? This cannot be undone.")) {
                window.showSpinner(true);
                try {
                    await api.posts.delete(post.id);
                    window.showToast("Post deleted successfully.", "success");
                    card.remove();
                    if (onPostDeleted) onPostDeleted(post.id);
                } catch (err) {
                    console.error("Delete error:", err);
                    window.showToast("Failed to delete post.", "error");
                } finally {
                    window.showSpinner(false);
                }
            }
        });
    }

    return card;
}

// Helpers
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
