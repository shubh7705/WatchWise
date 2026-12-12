from django.contrib.auth.models import User
from django.test import Client, TestCase, override_settings
from unittest.mock import patch
from accounts.models import CatalogOwner

from .models import Genre, Movie, Playlist


@override_settings(PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class WatchWiseFlows(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user("owner", password="owner-test-pass")
        cls.reader = User.objects.create_user("reader")
        cls.staff = User.objects.create_user("catalog", is_staff=True)
        cls.movie = Movie.objects.create(title="First movie")

    def post(self, path, payload):
        return self.client.post("/api/" + path, payload, content_type="application/json")

    def test_signup_profile_session_and_logout(self):
        self.client = Client(enforce_csrf_checks=True)
        path = "/api/auth/signup/"
        data = {"username": "viewer", "password": "Long-viewer-password-42", "email": "viewer@example.org"}
        self.assertEqual(self.client.post(path, data, content_type="application/json").status_code, 403)
        token = self.client.get("/api/auth/session/").json()["csrf"]
        response = self.client.post(path, data, content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(response.status_code, 201, response.content)
        token = response.json()["csrf"]
        profile = self.client.post("/api/auth/profile/", {"bio": "Film fan"}, content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertEqual(profile.json()["user"]["bio"], "Film fan")
        self.assertEqual(self.client.get("/api/auth/session/").json()["user"]["username"], "viewer")
        self.client.post("/api/auth/logout/", {}, content_type="application/json", HTTP_X_CSRFTOKEN=token)
        self.assertIsNone(self.client.get("/api/auth/session/").json()["user"])

    def test_login_checks_password_and_directory_is_public_fields_only(self):
        self.assertEqual(self.post("auth/login/", {"username": "owner", "password": "wrong"}).status_code, 401)
        self.assertEqual(self.post("auth/login/", {"username": "owner", "password": "owner-test-pass"}).status_code, 200)
        self.assertEqual(set(self.client.get("/api/auth/users/").json()["users"][0]), {"id", "username"})

    def test_catalog_requires_owner_and_creation_is_atomic(self):
        self.client.force_login(self.owner)
        self.assertEqual(self.post("movies/", {"title": "New"}).status_code, 403)
        self.client.force_login(self.staff)
        self.assertEqual(self.post("movies/", {"title": "Staff only"}).status_code, 403)
        CatalogOwner.objects.create(user=self.owner)
        self.client.force_login(self.owner)
        self.assertEqual(self.post("movies/", {"title": "Bad genre", "genres": [9999]}).status_code, 400)
        self.assertFalse(Movie.objects.filter(title="Bad genre").exists())
        genre = Genre.objects.create(name="Crime", tmdb_id=124)
        Genre.objects.create(name="Drama", tmdb_id=genre.pk)
        response = self.post("movies/", {"title": "Valid", "genres": [genre.pk]})
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()["movie"]["genres"], [genre.pk])

    @override_settings(GOOGLE_CLIENT_ID="test-client")
    @patch("accounts.google.verify_oauth2_token")
    def test_google_identity_and_password_linking(self, verify):
        claims = {"sub": "123", "email": "google@example.org", "email_verified": True}
        verify.return_value = claims
        payload = {"credential": "test-token"}
        first = self.post("auth/google/", payload).json()["user"]
        self.assertFalse(first["can_add_movies"])
        self.client.logout()
        self.assertEqual(self.post("auth/google/", payload).json()["user"]["id"], first["id"])
        self.client.logout()
        self.owner.email = "existing@example.org"
        self.owner.save()
        verify.return_value = dict(claims, sub="456", email=self.owner.email)
        self.assertEqual(self.post("auth/google/", payload).status_code, 409)
        self.client.force_login(self.owner)
        self.assertEqual(self.post("auth/google/", dict(payload, link=True, password="wrong")).status_code, 403)
        linked = self.post("auth/google/", dict(payload, link=True, password="owner-test-pass"))
        self.assertTrue(linked.json()["user"]["google_linked"])
        self.client.logout()
        self.assertEqual(self.post("auth/google/", payload).json()["user"]["id"], self.owner.id)
        verify.side_effect = ValueError("invalid")
        self.assertEqual(self.post("auth/google/", payload).status_code, 401)

    def test_review_validation_identity_and_deletion(self):
        self.client.force_login(self.owner)
        data = {"movie_id": self.movie.pk, "rating": 6}
        self.assertEqual(self.post("reviews/", data).status_code, 400)
        data["rating"] = 5
        review = self.post("reviews/", data).json()["review"]
        self.assertEqual(self.post("reviews/", data).json()["review"]["id"], review["id"])
        url = f'/api/reviews/{review["id"]}/'
        self.client.force_login(self.reader)
        self.assertEqual(self.client.delete(url).status_code, 403)
        self.client.force_login(self.owner)
        self.assertEqual(self.client.delete(url).status_code, 200)
        self.assertEqual(self.client.delete(url).status_code, 404)

    def test_watch_history_private_persistent_and_ordered(self):
        self.assertEqual(self.client.get("/api/watchlist/").status_code, 401)
        self.client.force_login(self.owner)
        entry = {"movie_id": self.movie.pk, "watched": True}
        first = self.post("watchlist/", entry).json()["history"]
        self.assertEqual(self.post("watchlist/", entry).json()["history"], first)
        second = Movie.objects.create(title="Second")
        history = self.post("watchlist/", {**entry, "movie_id": second.pk}).json()["history"]
        self.assertEqual([item["movie_id"] for item in history], [second.pk, self.movie.pk])
        self.client.force_login(self.reader)
        self.assertEqual(self.client.get("/api/watchlist/").json()["history"], [])

    def test_playlist_owner_and_idempotent_add(self):
        self.client.force_login(self.owner)
        playlist = self.post("playlists/", {"title": "Weekend"}).json()["playlist"]
        saved = self.post("playlists/", {"title": "Movie night", "movie_id": self.movie.pk})
        self.assertEqual(saved.json()["playlist"]["movies"], [self.movie.pk])
        rejected = self.post("playlists/", {"title": "Partial playlist", "movie_id": 123456})
        self.assertEqual(rejected.status_code, 404)
        self.assertFalse(Playlist.objects.filter(title="Partial playlist").exists())
        path = f'playlists/{playlist["id"]}/toggle-movie/'
        data = {"movie_id": self.movie.pk, "present": True}
        for _ in range(2):
            self.assertEqual(self.post(path, data).json()["playlist"]["movies"], [self.movie.pk])
        self.client.force_login(self.reader)
        self.assertEqual(self.post(path, data).status_code, 403)
        self.assertEqual(self.client.delete(f'/api/playlists/{playlist["id"]}/').status_code, 403)
        self.assertTrue(Playlist.objects.filter(pk=playlist["id"]).exists())

    def test_club_membership_and_discussion_persist(self):
        self.client.force_login(self.owner)
        club = self.post("clubs/", {"name": "Film club"}).json()["club"]
        self.assertTrue(club["is_member"])
        path = f'clubs/{club["id"]}/'
        self.client.force_login(self.reader)
        self.assertEqual(self.post(path + "posts/", {"content": "Hello"}).status_code, 403)
        self.assertEqual(self.post(path + "join/", {"joined": True}).json()["club"]["member_count"], 2)
        post = self.post(path + "posts/", {"content": "Hello"}).json()["post"]
        discussion = path + f'posts/{post["id"]}/'
        self.post(discussion + "comments/", {"text": "Hi"})
        self.post(discussion + "likes/", {})
        persisted = self.client.get("/api/" + path + "posts/").json()["posts"][0]
        self.assertEqual(persisted["comments"][0]["username"], "reader")
        self.assertEqual(persisted["comments"][0]["text"], "Hi")
        self.assertEqual(persisted["likes"], 1)
        summary = self.client.get("/api/clubs/").json()["clubs"][0]
        self.assertTrue(summary["is_member"])
        self.assertEqual(summary["post_count"], 1)
        self.assertNotIn("posts", summary)

    def test_catalog_pagination_and_query_count(self):
        Movie.objects.bulk_create([Movie(title=f"Movie {i}") for i in range(101)])
        with self.assertNumQueries(2):
            first = self.client.get("/api/movies/").json()
        second = self.client.get("/api/movies/", {"offset": first["next_offset"]}).json()
        self.assertEqual(len(first["movies"]), 100)
        self.assertEqual(len(second["movies"]), 2)
        self.assertIsNone(second["next_offset"])
