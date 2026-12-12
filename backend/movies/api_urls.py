from django.urls import path
from . import api_views
from accounts.google import google_auth

urlpatterns = [
    # Movies & Genres
    path("movies/", api_views.api_movies_list_create, name="api_movies_list_create"),
    path("movies/<int:movie_id>/", api_views.api_movie_delete, name="api_movie_delete"),
    path("movies/<int:movie_id>/delete/", api_views.api_movie_delete, name="api_movie_delete_alias"),
    path("genres/", api_views.api_genres_list, name="api_genres_list"),

    # Reviews
    path("reviews/", api_views.api_reviews_list_create, name="api_reviews_list_create"),
    path("reviews/<int:review_id>/", api_views.api_review_delete, name="api_review_delete"),

    # Playlists
    path("playlists/", api_views.api_playlists_list_create, name="api_playlists_list_create"),
    path("playlists/<int:playlist_id>/toggle-movie/", api_views.api_playlist_toggle_movie, name="api_playlist_toggle_movie"),
    path("playlists/<int:playlist_id>/", api_views.api_playlist_delete, name="api_playlist_delete"),

    # Watchlist
    path("watchlist/", api_views.api_watchlist, name="api_watchlist"),

    # Clubs
    path("clubs/", api_views.api_clubs_list_create, name="api_clubs_list_create"),
    path("clubs/<int:club_id>/join/", api_views.api_club_join_toggle, name="api_club_join_toggle"),
    path("clubs/<int:club_id>/posts/", api_views.api_club_post_create, name="api_club_post_create"),

    path("clubs/<int:club_id>/posts/<int:post_id>/comments/", api_views.comment),
    path("clubs/<int:club_id>/posts/<int:post_id>/likes/", api_views.like),
    path("auth/session/", api_views.session),
    path("auth/login/", api_views.sign_in),
    path("auth/signup/", api_views.sign_up),
    path("auth/google/", google_auth),
    path("auth/logout/", api_views.sign_out),
    path("auth/profile/", api_views.edit_profile),
    # Auth
    path("auth/users/", api_views.api_users_list, name="api_users_list"),

    # TMDb Search Proxy
    path("tmdb/search/", api_views.api_tmdb_search, name="api_tmdb_search"),
]
