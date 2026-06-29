from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import api_view, permission_classes
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from django.db.models import Sum
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Follow
from .serializers import (
    UserRegisterSerializer,
    UserSerializer,
    UpdateProfileSerializer,
    ChangePasswordSerializer,
    FollowListSerializer
)
from posts.models import Post, Like, Comment

User = get_user_model()

# Custom JWT Token Views
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)
        # Add extra user metadata to response payload
        request = self.context.get('request')
        profile_image_url = None
        if self.user.profile_image:
            if request:
                profile_image_url = request.build_absolute_uri(self.user.profile_image.url)
            else:
                profile_image_url = self.user.profile_image.url

        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'full_name': self.user.full_name,
            'profile_image': profile_image_url
        }
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


# User Registration View
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegisterSerializer
    permission_classes = (permissions.AllowAny,)

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            refresh = RefreshToken.for_user(user)
            profile_image_url = None
            if user.profile_image:
                profile_image_url = request.build_absolute_uri(user.profile_image.url)

            return Response({
                "message": "User registered successfully.",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "full_name": user.full_name,
                    "profile_image": profile_image_url
                }
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# User Logout View (Blacklist refresh token)
class LogoutView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if not refresh_token:
                return Response({"error": "Refresh token is required."}, status=status.HTTP_400_BAD_REQUEST)
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({"message": "Logged out successfully."}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": "Invalid token or token already blacklisted."}, status=status.HTTP_400_BAD_REQUEST)


# Profile Retrieval View (For authenticated user)
class UserProfileView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        serializer = UserSerializer(request.user, context={'request': request})
        return Response(serializer.data)


# Get Profile by Username View
class UserProfileDetailView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, username):
        user = get_object_or_404(User, username=username)
        serializer = UserSerializer(user, context={'request': request})
        return Response(serializer.data)


# Update Profile View
class UpdateProfileView(generics.UpdateAPIView):
    serializer_class = UpdateProfileSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user

    def put(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        if serializer.is_valid():
            self.perform_update(serializer)
            # Return full user serializer
            full_serializer = UserSerializer(instance, context={'request': request})
            return Response({
                "message": "Profile updated successfully.",
                "user": full_serializer.data
            }, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# Change Password View
class ChangePasswordView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def put(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        if serializer.is_valid():
            user = request.user
            if not user.check_password(serializer.validated_data['old_password']):
                return Response({"old_password": ["Wrong old password."]}, status=status.HTTP_400_BAD_REQUEST)
            user.set_password(serializer.validated_data['new_password'])
            user.save()
            return Response({"message": "Password changed successfully."}, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# Follow Action View
class FollowUserView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, user_id):
        following_user = get_object_or_404(User, id=user_id)
        if request.user == following_user:
            return Response({"error": "You cannot follow yourself."}, status=status.HTTP_400_BAD_REQUEST)
        
        follow, created = Follow.objects.get_or_create(
            follower=request.user,
            following=following_user
        )
        if not created:
            return Response({"message": "You are already following this user."}, status=status.HTTP_400_BAD_REQUEST)

        # Trigger notification
        from notifications.models import Notification
        Notification.objects.create(
            sender=request.user,
            receiver=following_user,
            notification_type='follow'
        )

        return Response({"message": f"Successfully followed {following_user.username}."}, status=status.HTTP_201_CREATED)


# Unfollow Action View
class UnfollowUserView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def delete(self, request, user_id):
        following_user = get_object_or_404(User, id=user_id)
        follow = Follow.objects.filter(follower=request.user, following=following_user)
        if follow.exists():
            follow.delete()
            return Response({"message": f"Successfully unfollowed {following_user.username}."}, status=status.HTTP_200_OK)
        return Response({"error": "You are not following this user."}, status=status.HTTP_400_BAD_REQUEST)


# Get Followers View
class FollowersListView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        username = request.query_params.get('username')
        if username:
            user = get_object_or_404(User, username=username)
        else:
            user = request.user
        
        followers = User.objects.filter(following__following=user)
        serializer = FollowListSerializer(followers, many=True, context={'request': request})
        return Response(serializer.data)


# Get Following View
class FollowingListView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        username = request.query_params.get('username')
        if username:
            user = get_object_or_404(User, username=username)
        else:
            user = request.user
            
        following = User.objects.filter(followers__follower=user)
        serializer = FollowListSerializer(following, many=True, context={'request': request})
        return Response(serializer.data)


# Search Users View
class SearchUsersView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        query = request.query_params.get('q', '')
        if not query:
            return Response([])
        users = User.objects.filter(
            models.Q(username__icontains=query) | models.Q(full_name__icontains=query)
        ).exclude(id=request.user.id)[:20]
        serializer = FollowListSerializer(users, many=True, context={'request': request})
        return Response(serializer.data)


# Dashboard Stats & Recent Activities View
class DashboardView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        user = request.user
        total_posts = Post.objects.filter(user=user).count()
        followers_count = Follow.objects.filter(following=user).count()
        following_count = Follow.objects.filter(follower=user).count()
        
        # Total Likes received
        likes_received = Like.objects.filter(post__user=user).count()
        
        # Recent Activities: recent likes, comments, and followers related to the user's posts or profile
        activities = []
        
        # Fetch notifications as recent activity source
        from notifications.models import Notification
        notifications = Notification.objects.filter(receiver=user).order_by('-created_at')[:10]
        
        for notif in notifications:
            activities.append({
                "id": notif.id,
                "type": notif.notification_type,
                "sender_username": notif.sender.username,
                "sender_profile_image": request.build_absolute_uri(notif.sender.profile_image.url) if notif.sender.profile_image else None,
                "post_id": notif.post.id if notif.post else None,
                "created_at": notif.created_at,
            })

        return Response({
            "total_posts": total_posts,
            "followers_count": followers_count,
            "following_count": following_count,
            "likes_received": likes_received,
            "recent_activities": activities
        })


# Get Suggested Users View (Users that you don't follow yet)
class SuggestedUsersView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        # Exclude self and users that the request user already follows
        following_ids = Follow.objects.filter(follower=request.user).values_list('following_id', flat=True)
        suggested = User.objects.exclude(
            id=request.user.id
        ).exclude(
            id__in=following_ids
        ).order_by('?')[:5]  # Limit to 5 random suggestions
        
        serializer = FollowListSerializer(suggested, many=True, context={'request': request})
        return Response(serializer.data)
