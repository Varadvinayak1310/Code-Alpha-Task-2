from django.urls import path
from .views import NotificationListView, MarkNotificationsReadView

urlpatterns = [
    path('notifications', NotificationListView.as_view(), name='notifications_list'),
    path('notifications/read', MarkNotificationsReadView.as_view(), name='notifications_mark_read'),
]
