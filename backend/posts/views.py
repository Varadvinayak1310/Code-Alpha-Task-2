from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db import models
from django.contrib.auth import get_user_model

from .models import Post, Comment, Like
from .serializers import PostSerializer, CommentSerializer
from accounts.models import Follow
from notifications.models import Notification

User = get_user_model()

# Custom IsOwnerOrReadOnly permission for posts and comments
class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.user == request.user


# Posts List & Create View
class PostListCreateView(generics.ListCreateAPIView):
    serializer_class = PostSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        user = self.request.user
        username = self.request.query_params.get('username')
        
        # Scenario 1: Fetch a specific user's posts
        if username:
            target_user = get_object_or_404(User, username=username)
            return Post.objects.filter(user=target_user).order_by('-created_at')
            
        # Scenario 2: Main Home Feed (Posts from users followed + own posts)
        following_ids = Follow.objects.filter(follower=user).values_list('following_id', flat=True)
        # Combine followed users and self
        feed_user_ids = list(following_ids) + [user.id]
        
        queryset = Post.objects.filter(user_id__in=feed_user_ids).order_by('-created_at')
        
        # Fallback: If feed is empty (e.g. user is new and doesn't follow anyone who posted), 
        # return all posts so feed is not empty
        if not queryset.exists():
            return Post.objects.all().order_by('-created_at')
            
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# Post Detail, Update & Delete View
class PostDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    permission_classes = (permissions.IsAuthenticated, IsOwnerOrReadOnly)


# Like Post View
class PostLikeView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, id):
        post = get_object_or_404(Post, id=id)
        like, created = Like.objects.get_or_create(user=request.user, post=post)
        
        if not created:
            return Response({"message": "You have already liked this post."}, status=status.HTTP_400_BAD_REQUEST)
        
        # Trigger Notification (only if user is not liking their own post)
        if post.user != request.user:
            Notification.objects.create(
                sender=request.user,
                receiver=post.user,
                notification_type='like',
                post=post
            )
            
        return Response({"message": "Post liked successfully."}, status=status.HTTP_201_CREATED)


# Unlike Post View
class PostUnlikeView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def delete(self, request, id):
        post = get_object_or_404(Post, id=id)
        like = Like.objects.filter(user=request.user, post=post)
        
        if like.exists():
            like.delete()
            return Response({"message": "Post unliked successfully."}, status=status.HTTP_200_OK)
        return Response({"error": "You have not liked this post."}, status=status.HTTP_400_BAD_REQUEST)


# Comment List & Create View
class CommentListCreateView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, id):
        post = get_object_or_404(Post, id=id)
        # Newest comments first
        comments = post.comments.all().order_by('-created_at')
        serializer = CommentSerializer(comments, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request, id):
        post = get_object_or_404(Post, id=id)
        text = request.data.get('comment')
        
        if not text or not text.strip():
            return Response({"comment": ["Comment text cannot be empty."]}, status=status.HTTP_400_BAD_REQUEST)
            
        comment = Comment.objects.create(
            post=post,
            user=request.user,
            comment=text.strip()
        )
        
        # Trigger Notification (only if commenting on someone else's post)
        if post.user != request.user:
            Notification.objects.create(
                sender=request.user,
                receiver=post.user,
                notification_type='comment',
                post=post
            )
            
        serializer = CommentSerializer(comment, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# Comment Delete View
class CommentDeleteView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def delete(self, request, id):
        comment = get_object_or_404(Comment, id=id)
        # Allow deletion if the user is the comment owner OR the post owner
        if comment.user == request.user or comment.post.user == request.user:
            comment.delete()
            return Response({"message": "Comment deleted successfully."}, status=status.HTTP_200_OK)
        return Response({"error": "You do not have permission to delete this comment."}, status=status.HTTP_403_FORBIDDEN)


# Search Posts View
class SearchPostsView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        query = request.query_params.get('q', '')
        if not query:
            return Response([])
        posts = Post.objects.filter(caption__icontains=query).order_by('-created_at')[:30]
        serializer = PostSerializer(posts, many=True, context={'request': request})
        return Response(serializer.data)
