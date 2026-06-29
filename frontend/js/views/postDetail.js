/* ==========================================================================
   VibeNet Single Post Detail View Controller
   ========================================================================== */

import { api, TokenManager } from '../api.js';
import { createPostCard } from '../components/postCard.js';

export const PostDetailView = {
    async render(container, postId) {
        if (!postId) {
            container.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--danger-color);">Invalid post ID.</div>`;
            return;
        }

        container.innerHTML = `
            <div class="post-detail-layout animate-fade-in">
                <!-- Post Card Area -->
                <div id="detail-post-card-container">
                    <div style="text-align: center; padding: 40px;">
                        <i class="fa-solid fa-circle-notch fa-spin" style="font-size: 32px; color: var(--primary-color);"></i>
                    </div>
                </div>

                <!-- Comments Board Area -->
                <div class="comments-section">
                    <div class="comments-header">Comments</div>
                    <div class="comments-list" id="detail-comments-list">
                        <div style="text-align: center; padding: 20px; color: var(--text-tertiary);">
                            <i class="fa-solid fa-circle-notch fa-spin"></i>
                        </div>
                    </div>
                    
                    <!-- Comment Input -->
                    <form id="comment-form" class="comment-input-area">
                        <textarea class="comment-textarea" placeholder="Add a comment..." required rows="1" maxlength="1000" id="comment-text-input"></textarea>
                        <button type="submit" class="post-comment-submit" id="comment-submit-btn">Post</button>
                    </form>
                </div>
            </div>
        `;

        const cardContainer = container.querySelector('#detail-post-card-container');
        const commentsList = container.querySelector('#detail-comments-list');
        const commentForm = container.querySelector('#comment-form');
        const commentInput = container.querySelector('#comment-text-input');
        const commentSubmit = container.querySelector('#comment-submit-btn');

        let postObj = null;

        const loadPostData = async () => {
            try {
                postObj = await api.posts.get(postId);
                cardContainer.innerHTML = '';
                
                const card = createPostCard(postObj, () => {
                    // Redirect to home if post was deleted
                    window.location.hash = '#/';
                });
                cardContainer.appendChild(card);
                
                await loadComments();
            } catch (err) {
                console.error(err);
                cardContainer.innerHTML = `
                    <div style="text-align: center; padding: 40px; color: var(--danger-color); font-weight: 600;">
                        <i class="fa-solid fa-triangle-exclamation" style="font-size: 32px; margin-bottom: 12px;"></i>
                        <p>Post not found. It may have been deleted.</p>
                    </div>
                `;
                commentsList.innerHTML = '';
                commentForm.classList.add('hidden');
            }
        };

        const loadComments = async () => {
            try {
                const comments = await api.comments.list(postId);
                commentsList.innerHTML = '';
                
                if (comments.length === 0) {
                    commentsList.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--text-tertiary); font-size: 13px;">No comments yet. Be the first to share your thoughts!</div>`;
                    return;
                }

                const currentUser = TokenManager.getUser();

                comments.forEach(comment => {
                    const initialAvatar = comment.user.profile_image || 'assets/default-avatar.png';
                    const isCommentOwner = currentUser && currentUser.id === comment.user.id;
                    const isPostOwner = postObj && currentUser && currentUser.id === postObj.user.id;
                    const canDelete = isCommentOwner || isPostOwner;

                    const item = document.createElement('div');
                    item.className = 'comment-item animate-fade-in';
                    item.dataset.id = comment.id;
                    item.innerHTML = `
                        <a href="#/profile/${comment.user.username}">
                            <img src="${initialAvatar}" alt="${comment.user.username}" class="post-avatar" style="width: 32px; height: 32px;" onerror="this.src='assets/default-avatar.png'">
                        </a>
                        <div class="comment-content">
                            <div>
                                <a href="#/profile/${comment.user.username}" class="commenter-name">${comment.user.username}</a>
                                <span>${escapeHtml(comment.comment)}</span>
                            </div>
                            <div class="comment-footer">
                                <span>${formatTimeAgo(new Date(comment.created_at))}</span>
                                ${canDelete ? `
                                    <button class="delete-comment-btn" data-id="${comment.id}"><i class="fa-solid fa-trash"></i> Delete</button>
                                ` : ''}
                            </div>
                        </div>
                    `;

                    // Bind comment deletion
                    if (canDelete) {
                        const delBtn = item.querySelector('.delete-comment-btn');
                        delBtn.addEventListener('click', async () => {
                            if (confirm("Delete comment?")) {
                                delBtn.disabled = true;
                                try {
                                    await api.comments.delete(comment.id);
                                    item.remove();
                                    window.showToast("Comment deleted", "success");
                                    // Refresh post card comment count if visible
                                    refreshPostCardCommentCount(-1);
                                } catch (e) {
                                    console.error(e);
                                    window.showToast("Could not delete comment.", "error");
                                    delBtn.disabled = false;
                                }
                            }
                        });
                    }

                    commentsList.appendChild(item);
                });
            } catch (err) {
                console.error(err);
                commentsList.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--danger-color); font-size: 13px;">Failed to load comments.</div>`;
            }
        };

        const refreshPostCardCommentCount = (delta) => {
            const countLink = cardContainer.querySelector('.view-comments-link');
            if (countLink && postObj) {
                postObj.comments_count = Math.max(0, postObj.comments_count + delta);
                if (postObj.comments_count > 0) {
                    countLink.innerText = `View all ${postObj.comments_count} comments`;
                } else {
                    countLink.innerText = `Write a comment...`;
                }
            }
        };

        // Form Submit handler
        commentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const text = commentInput.value.trim();
            if (!text) return;

            commentSubmit.disabled = true;
            commentSubmit.innerText = '...';

            try {
                await api.comments.create(postId, text);
                commentInput.value = '';
                // Reload comments
                await loadComments();
                // Update parent post card comments count
                refreshPostCardCommentCount(1);
            } catch (err) {
                console.error(err);
                window.showToast("Failed to post comment.", "error");
            } finally {
                commentSubmit.disabled = false;
                commentSubmit.innerText = 'Post';
            }
        });

        // Fire loads
        await loadPostData();
    }
};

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
