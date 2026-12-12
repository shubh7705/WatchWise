import json
from functools import wraps

from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ObjectDoesNotExist, ValidationError
from django.core.validators import URLValidator, validate_email
from django.db import connection, IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef, Prefetch, Q
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone

from accounts.models import CatalogOwner, UserProfile
from django.conf import settings
from groups.models import Group, GroupComment, GroupPost
from reviews.models import Review
from .models import Genre, Movie, Playlist, WatchHistory


def serialize_movie(movie):
    return {
        "id": movie.id,
        "title": movie.title,
        "original_title": movie.original_title or movie.title,
        "original_language": movie.original_language,
        "overview": movie.overview,
        "tagline": movie.tagline,
        "release_year": movie.release_year,
        "release_date": movie.release_date or "",
        "language": movie.language,
        "vote_average": movie.vote_average,
        "vote_count": movie.vote_count,
        "popularity": movie.popularity,
        "genres": [genre.pk for genre in movie.genres.all()],
        "poster": movie.poster,
        "backdrop": movie.backdrop,
        "duration_minutes": movie.duration_minutes,
        "trailer_url": movie.trailer_url,
        "streaming_on": movie.streaming_on or [],
        "mood_tags": movie.mood_tags or [],
        "featured": movie.featured,
        "tmdb_id": movie.tmdb_id,
        "created_by": movie.created_by_id,
    }


def serialize_review(review):
    return {
        "id": review.id,
        "movie_id": review.movie_id,
        "user_id": review.user_id,
        "username": review.user.username,
        "user_avatar": f"https://api.dicebear.com/7.x/bottts/svg?seed={review.user.username}",
        "rating": review.rating,
        "review_text": review.review_text,
        "contains_spoiler": review.contains_spoiler,
        "created_at": review.created_at.isoformat() if review.created_at else None,
    }


def serialize_playlist(playlist):
    return {
        "id": playlist.id,
        "title": playlist.title,
        "description": playlist.description,
        "cover": playlist.cover,
        "created_by": playlist.created_by_id,
        "created_by_name": playlist.created_by.username if playlist.created_by else "Anonymous",
        "movies": [movie.pk for movie in playlist.movies.all()],
        "created_at": playlist.created_at.isoformat() if playlist.created_at else None,
    }


def endpoint(*methods, public_read=False, anonymous=False, staff_write=False, owner_write=False):
    def decorate(view):
        @wraps(view)
        def wrapped(request, **kwargs):
            if request.method not in methods:
                return JsonResponse({"error": "Method not allowed"}, status=405)
            writing = request.method != "GET"
            if not (anonymous or (public_read and not writing)) and not request.user.is_authenticated:
                return JsonResponse({"error": "Please sign in."}, status=401)
            if writing and staff_write and not (request.user.is_staff or request.user.is_superuser):
                return JsonResponse({"error": "Staff access required."}, status=403)
            if writing and owner_write and not CatalogOwner.can_add(request.user):
                return JsonResponse({"error": "Only the catalog owner can add movies."}, status=403)
            try:
                if writing:
                    if request.content_type not in ("", None, "application/json", "application/octet-stream"):
                        return JsonResponse({"error": "Use application/json."}, status=415)
                    data = json.loads(request.body or b"{}")
                    if not isinstance(data, dict):
                        raise ValueError("Expected a JSON object.")
                    with transaction.atomic():
                        return view(request, data, **kwargs)
                return view(request, {}, **kwargs)
            except ObjectDoesNotExist:
                return JsonResponse({"error": "Record not found."}, status=404)
            except PermissionError:
                return JsonResponse({"error": "Permission denied."}, status=403)
            except ValidationError as exc:
                return JsonResponse({"error": " ".join(exc.messages)}, status=400)
            except (TypeError, ValueError, KeyError):
                return JsonResponse({"error": "Invalid request data."}, status=400)
            except IntegrityError:
                return JsonResponse({"error": "Conflicting or invalid record."}, status=409)
        return wrapped
    return decorate


def required_text(data, field):
    value = data.get(field)
    if not isinstance(value, str) or not value.strip():
        raise ValidationError(f"{field} is required.")
    return value.strip()


def page(request, queryset, key, serialize):
    offset = max(0, int(request.GET.get("offset", 0)))
    rows = list(queryset[offset:offset + 101])
    return JsonResponse({key: [serialize(row) for row in rows[:100]],
                         "next_offset": offset + 100 if len(rows) > 100 else None})


def account(user, profile=None):
    if not user.is_authenticated:
        return None
    if profile is None:
        profile, _ = UserProfile.objects.get_or_create(user=user)
    staff = user.is_staff or user.is_superuser
    avatar = profile.avatar_url or (profile.profile_image.url if profile.profile_image else "")
    return {"id": user.pk, "username": user.username, "email": user.email,
            "role": "admin" if staff else "user", "is_staff": staff, "bio": profile.bio,
            "can_add_movies": CatalogOwner.can_add(user), "google_linked": bool(profile.google_subject),
            "avatar": avatar or f"https://api.dicebear.com/7.x/bottts/svg?seed={user.username}"}


@endpoint("GET", anonymous=True)
def session(request, data):
    return JsonResponse({"user": account(request.user), "csrf": get_token(request),
                         "google_client_id": settings.GOOGLE_CLIENT_ID})


@endpoint("POST", anonymous=True)
def sign_in(request, data):
    identifier = required_text(data, "username")
    match = User.objects.filter(username__iexact=identifier).first()
    if not match:
        matches = list(User.objects.filter(email__iexact=identifier)[:2])
        match = matches[0] if len(matches) == 1 else None
    user = authenticate(request, username=match.username if match else identifier, password=data.get("password"))
    if user is None:
        return JsonResponse({"error": "Invalid username or password."}, status=401)
    login(request, user)
    return JsonResponse({"user": account(user), "csrf": get_token(request)})


@endpoint("POST", anonymous=True)
def sign_up(request, data):
    username = User.normalize_username(required_text(data, "username"))
    if username.casefold() == "shubh7705":
        raise ValidationError("Username is reserved.")
    email = data.get("email", "").strip()
    if email:
        validate_email(email)
    duplicates = Q(username__iexact=username)
    if email:
        duplicates |= Q(email__iexact=email)
    if User.objects.filter(duplicates).exists():
        raise ValidationError("Username or email already registered.")
    user = User(username=username, email=email)
    required_text(data, "password")
    validate_password(data["password"], user)
    user.set_password(data["password"])
    user.full_clean(validate_unique=False)
    user.save()
    profile = user.profile
    if data.get("bio"):
        profile.bio = data["bio"]
        profile.save(update_fields=["bio"])
    login(request, user)
    return JsonResponse({"user": account(user, profile), "csrf": get_token(request)}, status=201)


@endpoint("POST")
def sign_out(request, data):
    logout(request)
    return JsonResponse({"user": None, "csrf": get_token(request)})


@endpoint("POST")
def edit_profile(request, data):
    profile, _ = UserProfile.objects.get_or_create(user=request.user)
    profile.avatar_url = data.get("avatar", profile.avatar_url)
    profile.bio = data.get("bio", profile.bio)
    profile.full_clean()
    profile.save()
    return JsonResponse({"user": account(request.user)})


@endpoint("GET", public_read=True)
def api_users_list(request, data):
    return page(request, User.objects.order_by("pk"), "users", lambda u: {"id": u.pk, "username": u.username})


@transaction.atomic
def save_movie(data, creator):
    fields = ("original_title", "original_language", "overview", "tagline", "release_year",
              "release_date", "language", "vote_average", "vote_count", "popularity", "poster",
              "backdrop", "trailer_url", "duration_minutes", "streaming_on", "mood_tags", "featured", "tmdb_id")
    movie = Movie(title=required_text(data, "title"), created_by=creator,
                  **{key: data[key] for key in fields if key in data and data[key] is not None})
    movie.full_clean(exclude=["streaming_on", "mood_tags"])
    for field in ("streaming_on", "mood_tags"):
        if not isinstance(getattr(movie, field), list):
            raise ValidationError(f"{field} must be a list.")
    movie.save()
    ids = set(data.get("genres", []))
    genres = list(Genre.objects.filter(pk__in=ids))
    if len(ids) != len(genres):
        raise ValidationError("Unknown genre.")
    for item in data.get("tmdb_genres", []):
        genre, _ = Genre.objects.get_or_create(tmdb_id=item["id"], defaults={"name": required_text(item, "name")})
        genres.append(genre)
    movie.genres.set(genres)
    return movie


@endpoint("GET", "POST", public_read=True, owner_write=True)
def api_movies_list_create(request, data):
    if request.method == "GET":
        return page(request, Movie.objects.prefetch_related("genres").order_by("-created_at", "-pk"), "movies", serialize_movie)
    movie = save_movie(data, request.user)
    return JsonResponse({"movie": serialize_movie(movie), "genres": list(movie.genres.values("id", "name", "tmdb_id"))}, status=201)


@endpoint("POST", "DELETE", staff_write=True)
def api_movie_delete(request, data, movie_id):
    Movie.objects.get(pk=movie_id).delete()
    return JsonResponse({"success": True})


@endpoint("GET", public_read=True)
def api_genres_list(request, data):
    return JsonResponse({"genres": list(Genre.objects.order_by("name").values("id", "name", "tmdb_id"))})


@endpoint("GET", "POST", public_read=True)
def api_reviews_list_create(request, data):
    if request.method == "GET":
        qs = Review.objects.select_related("user").order_by("-created_at", "-pk")
        if request.GET.get("movie_id"):
            qs = qs.filter(movie_id=request.GET["movie_id"])
        return page(request, qs, "reviews", serialize_review)
    rating = data.get("rating")
    if type(rating) is not int or not 1 <= rating <= 5:
        raise ValidationError("Choose a rating between 1 and 5.")
    fields = {"rating": rating, "review_text": data.get("review_text", ""),
              "contains_spoiler": data.get("contains_spoiler", False)}
    if connection.vendor == "postgresql":
        review, created = save_postgres_review(request.user, data["movie_id"], fields)
    else:
        review, created = Review.objects.update_or_create(movie=Movie.objects.get(pk=data["movie_id"]),
                                                         user=request.user, defaults=fields)
        review.user = request.user
    return JsonResponse({"review": serialize_review(review)}, status=201 if created else 200)


def save_postgres_review(user, movie_id, fields):
    review = Review(user=user, movie_id=int(movie_id), **fields)
    review.contains_spoiler = Review._meta.get_field("contains_spoiler").get_prep_value(review.contains_spoiler)
    now = timezone.now()
    with connection.cursor() as cursor:
        cursor.execute("""
            INSERT INTO reviews_review
                (user_id, movie_id, rating, review_text, contains_spoiler, created_at, updated_at)
            SELECT %s, id, %s, %s, %s, %s, %s FROM movies_movie WHERE id = %s
            ON CONFLICT (user_id, movie_id) DO NOTHING
            RETURNING id, created_at
        """, [user.pk, review.rating, review.review_text, review.contains_spoiler, now, now, review.movie_id])
        row = cursor.fetchone()
        created = row is not None
        if not created:
            cursor.execute("""
                UPDATE reviews_review SET rating = %s, review_text = %s, contains_spoiler = %s, updated_at = %s
                WHERE user_id = %s AND movie_id = %s RETURNING id, created_at
            """, [review.rating, review.review_text, review.contains_spoiler, now, user.pk, review.movie_id])
            row = cursor.fetchone()
            if row is None:
                raise ObjectDoesNotExist
    review.pk, review.created_at = row
    return review, created


@endpoint("DELETE", "POST")
def api_review_delete(request, data, review_id):
    review = Review.objects.get(pk=review_id)
    if review.user_id != request.user.pk and not (request.user.is_staff or request.user.is_superuser):
        raise PermissionError
    review.delete()
    return JsonResponse({"success": True})


@endpoint("GET", "POST", public_read=True)
def api_playlists_list_create(request, data):
    if request.method == "GET":
        qs = Playlist.objects.select_related("created_by").prefetch_related("movies").order_by("-created_at", "-pk")
        return page(request, qs, "playlists", serialize_playlist)
    playlist = Playlist(created_by=request.user, title=required_text(data, "title"),
                        description=data.get("description", ""), cover=data.get("cover"))
    playlist.full_clean()
    playlist.save()
    if data.get("movie_id") is not None:
        playlist.movies.add(Movie.objects.get(pk=data["movie_id"]))
    return JsonResponse({"playlist": serialize_playlist(playlist)}, status=201)


def owned_playlist(request, playlist_id):
    playlist = Playlist.objects.select_for_update().get(pk=playlist_id)
    if playlist.created_by_id != request.user.pk:
        raise PermissionError
    return playlist


@endpoint("POST")
def api_playlist_toggle_movie(request, data, playlist_id):
    playlist = owned_playlist(request, playlist_id)
    movie = Movie.objects.get(pk=data["movie_id"])
    present = data.get("present")
    if present is None:
        present = not playlist.movies.filter(pk=movie.pk).exists()
    if present:
        playlist.movies.add(movie)
        if not playlist.cover:
            playlist.cover = movie.poster
            playlist.save(update_fields=["cover"])
    else:
        playlist.movies.remove(movie)
    return JsonResponse({"playlist": serialize_playlist(playlist)})


@endpoint("POST", "DELETE")
def api_playlist_delete(request, data, playlist_id):
    owned_playlist(request, playlist_id).delete()
    return JsonResponse({"success": True})


@endpoint("GET", "POST")
def api_watchlist(request, data):
    if request.method == "POST":
        movie = Movie.objects.get(pk=data["movie_id"])
        entry, created = WatchHistory.objects.select_for_update().get_or_create(user=request.user, movie=movie)
        watched = data.get("watched", created or not entry.watched)
        if watched and not entry.watched:
            entry.watched_at = timezone.now()
        entry.watched = watched
        entry.save()
    entries = list(WatchHistory.objects.filter(user=request.user, watched=True).order_by("-watched_at", "-pk")
                   .values("user_id", "movie_id", "watched_at"))
    return JsonResponse({"history": entries, "watched": [item["movie_id"] for item in entries]})


def club_query(user):
    membership = Group.members.through.objects.filter(group_id=OuterRef("pk"), user_id=user.pk)
    return Group.objects.select_related("created_by").annotate(member_count=Count("members", distinct=True), post_count=Count("posts", distinct=True), joined=Exists(membership))


def club_summary(club):
    return {"id": club.pk, "name": club.name, "description": club.description, "category": club.category,
            "avatar": club.avatar, "post_count": club.post_count, "created_by": club.created_by_id, "created_by_name": club.created_by.username,
            "member_count": club.member_count, "is_member": club.joined}


@endpoint("GET", "POST", public_read=True)
def api_clubs_list_create(request, data):
    if request.method == "GET":
        return page(request, club_query(request.user).order_by("pk"), "clubs", club_summary)
    club = Group(name=required_text(data, "name"), created_by=request.user, description=data.get("description", ""),
                 avatar=data.get("avatar"), category=data.get("category") or "Discussion")
    club.full_clean()
    club.save()
    club.members.add(request.user)
    return JsonResponse({"club": club_summary(club_query(request.user).get(pk=club.pk))}, status=201)


@endpoint("POST")
def api_club_join_toggle(request, data, club_id):
    club = Group.objects.select_for_update().get(pk=club_id)
    joined = data.get("joined")
    if joined is None:
        joined = not club.members.filter(pk=request.user.pk).exists()
    if joined:
        club.members.add(request.user)
    else:
        club.members.remove(request.user)
    return JsonResponse({"club": club_summary(club_query(request.user).get(pk=club.pk))})


def serialize_comment(comment):
    return {"id": comment.pk, "username": comment.user.username, "text": comment.content,
            "avatar": f"https://api.dicebear.com/7.x/bottts/svg?seed={comment.user.username}", "time": comment.created_at.strftime("%b %d")}


def serialize_post(post):
    return {"id": post.pk, "user_id": post.user_id, "username": post.user.username, "content": post.content,
            "avatar": f"https://api.dicebear.com/7.x/bottts/svg?seed={post.user.username}", "image": post.image,
            "created_at": post.created_at, "likes": post.likes_count, "timestamp": post.created_at.strftime("%b %d, %Y"),
            "comments": [serialize_comment(c) for c in post.comments.all()]}


def check_member(request, club_id):
    if not Group.objects.filter(pk=club_id, members=request.user).exists():
        raise PermissionError


@endpoint("GET", "POST", public_read=True)
def api_club_post_create(request, data, club_id):
    if request.method == "GET":
        qs = GroupPost.objects.filter(group_id=club_id).select_related("user").prefetch_related(
            Prefetch("comments", queryset=GroupComment.objects.select_related("user").order_by("created_at", "pk")))
        return page(request, qs.order_by("-created_at", "-pk"), "posts", serialize_post)
    check_member(request, club_id)
    image = data.get("image") or None
    if image:
        URLValidator(schemes=["https", "http"])(image)
    content = data.get("content", "").strip()
    if not (content or image):
        raise ValidationError("Enter a message or image URL.")
    post = GroupPost.objects.create(group_id=club_id, user=request.user, content=content, image=image)
    return JsonResponse({"post": serialize_post(post)}, status=201)


@endpoint("POST")
def comment(request, data, club_id, post_id):
    check_member(request, club_id)
    post = GroupPost.objects.get(group_id=club_id, pk=post_id)
    item = GroupComment.objects.create(post=post, user=request.user, content=required_text(data, "text"))
    return JsonResponse({"comment": serialize_comment(item)}, status=201)


@endpoint("POST")
def like(request, data, club_id, post_id):
    check_member(request, club_id)
    post = GroupPost.objects.select_for_update().get(group_id=club_id, pk=post_id)
    post.likes_count += 1
    post.save(update_fields=["likes_count"])
    return JsonResponse({"likes": post.likes_count})


@endpoint("GET")
def api_tmdb_search(request, data):
    from .tmdb import fetch_movie_data
    if not CatalogOwner.can_add(request.user):
        raise PermissionError
    movie = fetch_movie_data(required_text(request.GET, "title"), request.GET.get("year"))
    if not movie:
        return JsonResponse({"error": "Movie metadata unavailable."}, status=404)
    return JsonResponse(movie)
