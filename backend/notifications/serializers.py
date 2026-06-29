from rest_framework import serializers
from .models import Notification
from posts.serializers import PostUserSerializer

class NotificationSerializer(serializers.ModelSerializer):
    sender = PostUserSerializer(read_only=True)
    post_id = serializers.IntegerField(source='post.id', read_only=True, allow_null=True)

    class Meta:
        model = Notification
        fields = ('id', 'sender', 'notification_type', 'post_id', 'is_read', 'created_at')
        read_only_fields = ('id', 'sender', 'notification_type', 'post_id', 'is_read', 'created_at')
