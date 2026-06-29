/* ==========================================================================
   VibeNet Auth View Controller
   ========================================================================== */

import { api } from '../api.js';

export const AuthView = {
    renderLogin(container, navigateTo) {
        container.innerHTML = `
            <div class="auth-card">
                <div class="auth-header">
                    <h1 class="auth-logo">VibeNet</h1>
                    <p class="auth-subtitle">Log in to see photos and videos from your friends.</p>
                </div>
                
                <form id="login-form" class="auth-form">
                    <div class="form-group">
                        <input type="text" id="login-username" class="form-control" placeholder="Username" required autocomplete="username">
                    </div>
                    <div class="form-group">
                        <input type="password" id="login-password" class="form-control" placeholder="Password" required autocomplete="current-password">
                    </div>
                    
                    <div class="form-group row" style="display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--text-secondary);">
                        <input type="checkbox" id="login-remember" checked style="width: auto;">
                        <label for="login-remember">Remember Me</label>
                    </div>
                    
                    <div class="error-message hidden" id="login-error" style="color: var(--danger-color); font-size: 13px; text-align: center; font-weight: 600;"></div>
                    
                    <button type="submit" class="btn btn-primary w-100" id="login-submit">
                        <span>Log In</span>
                    </button>
                </form>
                
                <div class="auth-footer">
                    <p>Don't have an account? <a href="#/register" id="go-to-register">Sign up</a></p>
                </div>
            </div>
        `;

        // Bind form submit
        const form = container.querySelector('#login-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = container.querySelector('#login-username').value.trim();
            const password = container.querySelector('#login-password').value;
            const rememberMe = container.querySelector('#login-remember').checked;
            const errorDiv = container.querySelector('#login-error');
            const submitBtn = container.querySelector('#login-submit');

            errorDiv.classList.add('hidden');
            submitBtn.disabled = true;
            submitBtn.querySelector('span').innerText = 'Logging in...';

            try {
                await api.auth.login(username, password, rememberMe);
                window.showToast('Successfully logged in!', 'success');
                navigateTo('/');
            } catch (err) {
                console.error(err);
                let message = 'Invalid username or password.';
                if (err.data && err.data.detail) {
                    message = err.data.detail;
                }
                errorDiv.innerText = message;
                errorDiv.classList.remove('hidden');
            } finally {
                submitBtn.disabled = false;
                submitBtn.querySelector('span').innerText = 'Log In';
            }
        });
    },

    renderRegister(container, navigateTo) {
        container.innerHTML = `
            <div class="auth-card">
                <div class="auth-header">
                    <h1 class="auth-logo">VibeNet</h1>
                    <p class="auth-subtitle">Sign up to see photos and videos from your friends.</p>
                </div>
                
                <form id="register-form" class="auth-form">
                    <div class="form-group">
                        <input type="text" id="reg-username" class="form-control" placeholder="Username" required autocomplete="username">
                        <small id="reg-username-err" style="color: var(--danger-color); font-size: 11px;"></small>
                    </div>
                    <div class="form-group">
                        <input type="text" id="reg-fullname" class="form-control" placeholder="Full Name" required autocomplete="name">
                    </div>
                    <div class="form-group">
                        <input type="email" id="reg-email" class="form-control" placeholder="Email Address" required autocomplete="email">
                        <small id="reg-email-err" style="color: var(--danger-color); font-size: 11px;"></small>
                    </div>
                    <div class="form-group">
                        <input type="password" id="reg-password" class="form-control" placeholder="Password (Min. 8 characters)" required autocomplete="new-password">
                        <small id="reg-password-err" style="color: var(--danger-color); font-size: 11px;"></small>
                    </div>
                    <div class="form-group">
                        <input type="password" id="reg-confirm" class="form-control" placeholder="Confirm Password" required autocomplete="new-password">
                        <small id="reg-confirm-err" style="color: var(--danger-color); font-size: 11px;"></small>
                    </div>
                    
                    <div class="error-message hidden" id="register-error" style="color: var(--danger-color); font-size: 13px; text-align: center; font-weight: 600;"></div>
                    
                    <button type="submit" class="btn btn-primary w-100" id="register-submit">
                        <span>Sign Up</span>
                    </button>
                </form>
                
                <div class="auth-footer">
                    <p>Have an account? <a href="#/login" id="go-to-login">Log in</a></p>
                </div>
            </div>
        `;

        const form = container.querySelector('#register-form');
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = container.querySelector('#reg-username').value.trim();
            const fullname = container.querySelector('#reg-fullname').value.trim();
            const email = container.querySelector('#reg-email').value.trim();
            const password = container.querySelector('#reg-password').value;
            const confirmPassword = container.querySelector('#reg-confirm').value;
            
            const errorDiv = container.querySelector('#register-error');
            const submitBtn = container.querySelector('#register-submit');
            
            // Clear prior errors
            container.querySelectorAll('small').forEach(el => el.innerText = '');
            errorDiv.classList.add('hidden');
            
            if (password.length < 8) {
                container.querySelector('#reg-password-err').innerText = 'Password must be at least 8 characters long.';
                return;
            }

            if (password !== confirmPassword) {
                container.querySelector('#reg-confirm-err').innerText = 'Passwords do not match.';
                return;
            }

            submitBtn.disabled = true;
            submitBtn.querySelector('span').innerText = 'Signing up...';

            try {
                await api.auth.register(username, email, password, confirmPassword, fullname);
                // Automatically log in after registration
                await api.auth.login(username, password, true);
                window.showToast('Registration successful! Welcome!', 'success');
                navigateTo('/');
            } catch (err) {
                console.error(err);
                if (err.data) {
                    // Populate field specific errors
                    if (err.data.username) {
                        container.querySelector('#reg-username-err').innerText = err.data.username.join(' ');
                    }
                    if (err.data.email) {
                        container.querySelector('#reg-email-err').innerText = err.data.email.join(' ');
                    }
                    if (err.data.password) {
                        container.querySelector('#reg-password-err').innerText = err.data.password.join(' ');
                    }
                    if (err.data.confirm_password) {
                        container.querySelector('#reg-confirm-err').innerText = err.data.confirm_password.join(' ');
                    }
                    if (err.data.non_field_errors) {
                        errorDiv.innerText = err.data.non_field_errors.join(' ');
                        errorDiv.classList.remove('hidden');
                    }
                } else {
                    errorDiv.innerText = 'Registration failed. Please check network connection.';
                    errorDiv.classList.remove('hidden');
                }
            } finally {
                submitBtn.disabled = false;
                submitBtn.querySelector('span').innerText = 'Sign Up';
            }
        });
    }
};
