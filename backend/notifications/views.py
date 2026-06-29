from rest_framework import status, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from .models import Notification
from .serializers import NotificationSerializer

class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        # Return notifications where receiver is the current user
        return Notification.objects.filter(receiver=self.request.user).order_by('-created_at')


class MarkNotificationsReadView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def put(self, request):
        notifications = Notification.objects.filter(receiver=request.user, is_read=False)
        count = notifications.count()
        notifications.update(is_read=True)
        return Response({
            "message": f"Successfully marked {count} notifications as read."
        }, status=status.HTTP_200_OK)
