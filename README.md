# VibeNet - Full-Stack Social Media Web Application

VibeNet is a responsive, feature-rich social media platform inspired by Instagram. It is built using Django REST Framework for a robust, secure backend and a modern Single Page Application (SPA) frontend in Vanilla JavaScript, HTML5, and CSS3. 

---

## 🚀 Key Features

1. **Secure JWT Authentication**: Sign up, log in, secure session handling, dynamic access token refreshes, and password validations.
2. **User Profiles**: View stats, upload avatars, edit name/bios, and list followers and followings in interactive modal dialogs.
3. **Card-Based Feed**: Displays posts from followed creators. Integrates liking and unliking with micro-animations.
4. **Rich Social Layer**: Follow and unfollow users, list followers/following, view suggested users sidebar.
5. **Commenting System**: Write and delete comments, sorted newest first.
6. **Real-time Notifications**: Alerts for new followers, post likes, and comments. Includes a "Mark all as read" capability.
7. **Search Engine**: Search for users (by username/name) and post captions.
8. **Interactive Analytics Dashboard**: Visualizes stats (Posts Count, Total Likes Received, Followers) and lists a timeline of recent profile activities.
9. **Dark & Light Mode**: Seamless variable-based toggle with animation transitions.

---

## 🛠️ Tech Stack

* **Backend**: Django & Django REST Framework, SimpleJWT (JSON Web Token), Django CORS Headers.
* **Database**: MySQL (preferred) or SQLite (configured out-of-the-box fallback).
* **Frontend**: HTML5, Vanilla CSS3 (modern flex/grid layers, custom variables), Vanilla JavaScript (Router, Fetch API Wrapper, Modular View Controllers).

---

## 📦 Project Directory Layout

```
Task2/
├── requirements.txt         # Backend dependencies (Django, SimpleJWT, Pillow, etc.)
├── schema.sql               # Database table structure documentation
├── README.md                # System execution guide
├── backend/                 # Django Project Core
│   ├── manage.py
│   ├── .env.example
│   ├── social_media/        # Project settings & URL routing configs
│   ├── accounts/            # Users, Follows, custom Seeding commands, Dashboard
│   ├── posts/               # Posts, Likes, Comments
│   └── notifications/       # User Alerts
└── frontend/                # Frontend SPA Client
    ├── index.html           # SPA Shell Layout
    ├── css/style.css        # Responsive styling sheets
    └── js/
        ├── app.js           # Client router, global controllers
        ├── api.js           # Fetch API wrapper with auto JWT refreshes
        ├── components/      # Reusable UI card components
        └── views/           # UI view controllers
```

---

## ⚙️ Installation & Local Setup

Ensure you have **Python 3.8+** installed.

### 1. Set Up Virtual Environment & Dependencies
In the root directory, execute:
```powershell
# Create virtual environment
python -m venv .venv

# Activate virtual environment
.venv\Scripts\activate

# Install Python requirements
pip install -r requirements.txt
```

### 2. Configure Environment Variables
Copy `.env.example` inside the `backend` folder to a new `.env` file:
```powershell
Copy-Item -Path backend\.env.example -Destination backend\.env
```
Open `backend/.env` to configure your database. By default, it connects to **SQLite** (`DB_ENGINE=django.db.backends.sqlite3`) for instant, out-of-the-box setup. If you wish to use **MySQL**, change `DB_ENGINE` to `django.db.backends.mysql` and configure your credentials.

### 3. Apply Migrations
Set up your database tables by running:
```powershell
cd backend
..\.venv\Scripts\python manage.py migrate
```

### 4. Seed the Database
Populate your database with rich demo data (15 mock users with custom avatar icons, 50 posts with generated graphics, 100 comments, random likes, and follows):
```powershell
..\.venv\Scripts\python manage.py seed_data
```

### 5. Launch the Server
Start the Django development server:
```powershell
..\.venv\Scripts\python manage.py runserver
```
The application will launch on **`http://localhost:8000`**. Open this URL in your web browser!

---

## 🔑 Seeding Accounts

To log in and play around with the seeded mock data, use any of these credentials:
* **Usernames**: `alice`, `bob`, `charlie`, `david`, `eve`, `frank`, `grace`, `helen`, `ian`, `julia`, `kevin`, `lisa`, `mike`, `nancy`, `oscar`
* **Default Password**: `password123` (common to all seeded users)

---

## 🔒 Security Implementations

* **JWT Lifecycle**: Auth access tokens are valid for 60 minutes. Refreshes are valid for 7 days. The client's `api.js` automatically detects 401 Unauthorized errors, requests a fresh access token silently in the background, and retries the original request seamlessly.
* **SQL Injection & XSS Protection**: Powered by Django's ORM query parameterized escapes and strict client-side DOM text manipulation (e.g. `escapeHtml()` helper mapping for captions and comments).
* **Django CORS Headers**: Configured to restrict unauthorized cross-origin requests.
* **Authorization Checks**: Custom middlewares verify resource ownership (e.g. only comments' owners or posts' owners can delete comments; only the post author can delete a post).
