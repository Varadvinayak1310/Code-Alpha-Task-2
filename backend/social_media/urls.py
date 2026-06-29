import os
import mimetypes
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import HttpResponse, Http404

def serve_frontend(request, path=''):
    if not path or path == '/':
        path = 'index.html'
        
    frontend_dir = os.path.join(settings.BASE_DIR.parent, 'frontend')
    file_path = os.path.join(frontend_dir, path)
    
    # Security: prevent directory traversal
    if not os.path.abspath(file_path).startswith(os.path.abspath(frontend_dir)):
        raise Http404("Forbidden")
        
    if not os.path.exists(file_path) or os.path.isdir(file_path):
        # SPA routing fallback: serve index.html for unknown files (excluding api requests)
        file_path = os.path.join(frontend_dir, 'index.html')
        if not os.path.exists(file_path):
            raise Http404("SPA index.html not found")
            
    content_type, _ = mimetypes.guess_type(file_path)
    if not content_type:
        content_type = 'application/octet-stream'
        
    with open(file_path, 'rb') as f:
        return HttpResponse(f.read(), content_type=content_type)

urlpatterns = [
    # Django Admin
    path('admin/', admin.site.urls),
    
    # API endpoints
    path('api/', include('accounts.urls')),
    path('api/', include('posts.urls')),
    path('api/', include('notifications.urls')),
]

# Append media & static patterns for development BEFORE catch-all
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Frontend catch-all (Must be last)
urlpatterns += [
    path('', serve_frontend, {'path': ''}, name='frontend_index'),
    path('<path:path>', serve_frontend, name='frontend_static'),
]
