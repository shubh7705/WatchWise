from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from .views import home_view, frontend_view

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', home_view, name='health'),
    path('', frontend_view),
    path('api/', include('movies.api_urls')),
    re_path(r"^(?:movies|explore|clubs|playlists|profile|login|signup)(?:/.*)?$", frontend_view),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
