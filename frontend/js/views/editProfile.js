/* ==========================================================================
   VibeNet Edit Profile View Controller
   ========================================================================== */

import { api, TokenManager } from '../api.js';

export const EditProfileView = {
    async render(container, navigateTo) {
        const user = TokenManager.getUser();
        if (!user) {
            navigateTo('/login');
            return;
        }

        container.innerHTML = `
            <div class="edit-profile-card animate-fade-in">
                <h2 style="margin-bottom: 24px;">Edit Profile</h2>
                
                <div class="edit-profile-avatar-row">
                    <img src="${user.profile_image || 'assets/default-avatar.png'}" alt="${user.username}" class="edit-profile-avatar" id="edit-avatar-preview" onerror="this.src='assets/default-avatar.png'">
                    <div class="edit-profile-avatar-info">
                        <span style="font-weight: 700;">${user.username}</span>
                        <button type="button" class="change-pic-btn" id="change-pic-btn">Change Profile Photo</button>
                        <input type="file" id="avatar-file-input" accept="image/*" hidden>
                    </div>
                </div>

                <form id="edit-profile-form" class="edit-profile-form">
                    <div class="form-group">
                        <label for="edit-fullname">Full Name</label>
                        <input type="text" id="edit-fullname" class="form-control" value="${user.full_name || ''}" placeholder="Full name">
                    </div>
                    <div class="form-group">
                        <label for="edit-bio">Bio</label>
                        <textarea id="edit-bio" class="form-control" placeholder="Tell us about yourself..." maxlength="500" rows="4">${user.bio || ''}</textarea>
                    </div>
                    
                    <button type="submit" class="btn btn-primary w-100" id="profile-save-btn">Save Settings</button>
                </form>

                <div class="divider"></div>

                <h3 style="margin-bottom: 16px; margin-top: 12px;">Change Password</h3>
                
                <form id="change-password-form" class="edit-profile-form">
                    <div class="form-group">
                        <label for="pw-old">Old Password</label>
                        <input type="password" id="pw-old" class="form-control" placeholder="Old Password" required autocomplete="current-password">
                        <small id="pw-old-err" style="color: var(--danger-color); font-size: 11px;"></small>
                    </div>
                    <div class="form-group">
                        <label for="pw-new">New Password (Min. 8 characters)</label>
                        <input type="password" id="pw-new" class="form-control" placeholder="New Password" required autocomplete="new-password">
                        <small id="pw-new-err" style="color: var(--danger-color); font-size: 11px;"></small>
                    </div>
                    <div class="form-group">
                        <label for="pw-confirm">Confirm New Password</label>
                        <input type="password" id="pw-confirm" class="form-control" placeholder="Confirm Password" required autocomplete="new-password">
                        <small id="pw-confirm-err" style="color: var(--danger-color); font-size: 11px;"></small>
                    </div>

                    <button type="submit" class="btn btn-secondary w-100" id="password-save-btn">Update Password</button>
                </form>
            </div>
        `;

        const formProfile = container.querySelector('#edit-profile-form');
        const formPassword = container.querySelector('#change-password-form');
        const fileInput = container.querySelector('#avatar-file-input');
        const changePicBtn = container.querySelector('#change-pic-btn');
        const avatarPreview = container.querySelector('#edit-avatar-preview');

        // Initial profile fetch to populate fields with latest (in case cache is stale)
        try {
            const freshUser = await api.profile.get();
            // Update cache
            TokenManager.setUser(freshUser);
            container.querySelector('#edit-fullname').value = freshUser.full_name || '';
            container.querySelector('#edit-bio').value = freshUser.bio || '';
            if (freshUser.profile_image) {
                avatarPreview.src = freshUser.profile_image;
            }
        } catch (err) {
            console.error("Failed to load fresh user settings:", err);
        }

        // Image file picker binding
        changePicBtn.addEventListener('click', () => fileInput.click());
        avatarPreview.addEventListener('click', () => fileInput.click());

        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    avatarPreview.src = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });

        // Save Profile Details
        formProfile.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fullName = container.querySelector('#edit-fullname').value.trim();
            const bio = container.querySelector('#edit-bio').value.trim();
            const imageFile = fileInput.files[0];

            const saveBtn = container.querySelector('#profile-save-btn');
            saveBtn.disabled = true;
            saveBtn.innerText = 'Saving...';
            window.showSpinner(true);

            try {
                const res = await api.profile.update(fullName, bio, imageFile);
                TokenManager.setUser(res.user);
                
                // Update global UI avatars
                const headerAvatar = document.getElementById('nav-profile-pic');
                const mobileAvatar = document.getElementById('mobile-nav-profile-pic');
                if (headerAvatar && res.user.profile_image) headerAvatar.src = res.user.profile_image;
                if (mobileAvatar && res.user.profile_image) mobileAvatar.src = res.user.profile_image;

                window.showToast("Profile settings updated successfully!", "success");
                navigateTo('/profile');
            } catch (err) {
                console.error(err);
                window.showToast("Could not save settings.", "error");
            } finally {
                saveBtn.disabled = false;
                saveBtn.innerText = 'Save Settings';
                window.showSpinner(false);
            }
        });

        // Update Password
        formPassword.addEventListener('submit', async (e) => {
            e.preventDefault();
            const oldPassword = container.querySelector('#pw-old').value;
            const newPassword = container.querySelector('#pw-new').value;
            const confirmPassword = container.querySelector('#pw-confirm').value;

            // Clear errors
            container.querySelectorAll('#change-password-form small').forEach(el => el.innerText = '');

            if (newPassword.length < 8) {
                container.querySelector('#pw-new-err').innerText = 'Password must be at least 8 characters long.';
                return;
            }

            if (newPassword !== confirmPassword) {
                container.querySelector('#pw-confirm-err').innerText = 'Passwords do not match.';
                return;
            }

            const pwBtn = container.querySelector('#password-save-btn');
            pwBtn.disabled = true;
            pwBtn.innerText = 'Updating password...';

            try {
                await api.profile.changePassword(oldPassword, newPassword, confirmPassword);
                window.showToast("Password updated successfully!", "success");
                formPassword.reset();
            } catch (err) {
                console.error(err);
                if (err.data) {
                    if (err.data.old_password) {
                        container.querySelector('#pw-old-err').innerText = err.data.old_password.join(' ');
                    }
                    if (err.data.new_password) {
                        container.querySelector('#pw-new-err').innerText = err.data.new_password.join(' ');
                    }
                    if (err.data.confirm_password) {
                        container.querySelector('#pw-confirm-err').innerText = err.data.confirm_password.join(' ');
                    }
                } else {
                    window.showToast("Password update failed. Double-check your current password.", "error");
                }
            } finally {
                pwBtn.disabled = false;
                pwBtn.innerText = 'Update Password';
            }
        });
    }
};
