from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    CustomTokenObtainPairView,
    RegisterView,
    LogoutView,
    UserProfileView,
    UserProfileDetailView,
    UpdateProfileView,
    ChangePasswordView,
    FollowUserView,
    UnfollowUserView,
    FollowersListView,
    FollowingListView,
    SearchUsersView,
    DashboardView,
    SuggestedUsersView
)

urlpatterns = [
    # Auth
    path('register', RegisterView.as_view(), name='auth_register'),
    path('login', CustomTokenObtainPairView.as_view(), name='auth_login'),
    path('token/refresh', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout', LogoutView.as_view(), name='auth_logout'),
    
    # Profile
    path('profile', UserProfileView.as_view(), name='user_profile'),
    path('profile/update', UpdateProfileView.as_view(), name='user_profile_update'),
    path('profile/change-password', ChangePasswordView.as_view(), name='user_profile_change_password'),
    path('profile/<str:username>', UserProfileDetailView.as_view(), name='user_profile_detail'),
    
    # Follow
    path('follow/<int:user_id>', FollowUserView.as_view(), name='follow_user'),
    path('unfollow/<int:user_id>', UnfollowUserView.as_view(), name='unfollow_user'),
    path('followers', FollowersListView.as_view(), name='user_followers'),
    path('following', FollowingListView.as_view(), name='user_following'),
    path('suggested-users', SuggestedUsersView.as_view(), name='suggested_users'),
    
    # Search
    path('search/users', SearchUsersView.as_view(), name='search_users'),
    
    # Dashboard
    path('dashboard', DashboardView.as_view(), name='user_dashboard'),
]
