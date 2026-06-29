from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Post, Comment, Like

User = get_user_model()

class PostUserSerializer(serializers.ModelSerializer):
    profile_image = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'full_name', 'profile_image')

    def get_profile_image(self, obj):
        if obj.profile_image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.profile_image.url)
            return obj.profile_image.url
        return None


class CommentSerializer(serializers.ModelSerializer):
    user = PostUserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ('id', 'post', 'user', 'comment', 'created_at')
        read_only_fields = ('id', 'post', 'user', 'created_at')


class PostSerializer(serializers.ModelSerializer):
    user = PostUserSerializer(read_only=True)
    likes_count = serializers.SerializerMethodField()
    comments_count = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    image = serializers.ImageField(required=True)

    class Meta:
        model = Post
        fields = ('id', 'user', 'image', 'caption', 'likes_count', 'comments_count', 'is_liked', 'created_at')
        read_only_fields = ('id', 'user', 'likes_count', 'comments_count', 'is_liked', 'created_at')

    def get_likes_count(self, obj):
        return obj.likes.count()

    def get_comments_count(self, obj):
        return obj.comments.count()

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user and request.user.is_authenticated:
            return Like.objects.filter(user=request.user, post=obj).exists()
        return False
