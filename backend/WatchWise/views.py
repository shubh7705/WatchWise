from django.conf import settings
from django.http import FileResponse, JsonResponse

def home_view(request):
    """
    Root API health check and endpoint directory.
    """
    return JsonResponse({
        "name": "WatchWise API",
        "version": "2.0.0",
        "status": "healthy",
        "endpoints": {
            "movies": "/api/movies/",
            "genres": "/api/genres/",
            "reviews": "/api/reviews/",
            "playlists": "/api/playlists/",
            "clubs": "/api/clubs/",
            "watchlist": "/api/watchlist/",
            "users": "/api/auth/users/",
        }
    })

def frontend_view(request):
    index = settings.BASE_DIR / "frontend_dist" / "index.html"
    if index.is_file():
        return FileResponse(index.open("rb"), content_type="text/html")
    return home_view(request)
