from django.urls import path
from .views import (
    PostListCreateView,
    PostDetailView,
    PostLikeView,
    PostUnlikeView,
    CommentListCreateView,
    CommentDeleteView,
    SearchPostsView
)

urlpatterns = [
    # Posts core
    path('posts', PostListCreateView.as_view(), name='posts_list_create'),
    path('posts/<int:pk>', PostDetailView.as_view(), name='post_detail'),
    
    # Likes
    path('posts/<int:id>/like', PostLikeView.as_view(), name='post_like'),
    path('posts/<int:id>/unlike', PostUnlikeView.as_view(), name='post_unlike'),
    
    # Comments
    path('posts/<int:id>/comments', CommentListCreateView.as_view(), name='post_comments'),
    path('comments/<int:id>', CommentDeleteView.as_view(), name='comment_delete'),
    
    # Search
    path('search/posts', SearchPostsView.as_view(), name='search_posts'),
]
