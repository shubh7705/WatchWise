import requests
from django.conf import settings

url_movie = "https://api.themoviedb.org/3/search/movie"
url_movie_details = "https://api.themoviedb.org/3/movie"
TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500"
TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/original"

def fetch_movie_data(title, year=None):
    key = settings.TMDB_API_KEY
    if not title or not key:
        return None

    params = {
        "query": title,
        "include_adult": False,
        "language": "en-US",
        "page": 1
    }
    headers = {"accept": "application/json"}
    credentials = {}
    if "." in key:
        headers["Authorization"] = f"Bearer {key}"
    else:
        credentials["api_key"] = key
    params.update(credentials)
    if year:
        params["year"] = year

    try:
        # Step 1: Search movie
        response = requests.get(
            url_movie,
            headers=headers,
            params=params,
            timeout=5
        )
        response.raise_for_status()

        results = response.json().get("results", [])
        if not results:
            return None

        movie = results[0]
        movie_id = movie.get("id")

        # Step 2: Get extended details with videos
        runtime = None
        genre_ids = movie.get("genre_ids", [])
        tagline = ""
        trailer_url = ""

        details = {}
        try:
            details_response = requests.get(
                f"{url_movie_details}/{movie_id}",
                headers=headers,
                params={**credentials, "language": "en-US", "append_to_response": "videos"},
                timeout=5
            )
            if details_response.ok:
                details = details_response.json()
                runtime = details.get("runtime")
                genre_ids = [g["id"] for g in details.get("genres", [])]
                tagline = details.get("tagline", "")

                videos = details.get("videos", {}).get("results", [])
                for v in videos:
                    if v.get("type") == "Trailer" and v.get("site") == "YouTube":
                        trailer_url = f"https://www.youtube.com/watch?v={v.get('key')}"
                        break
        except requests.exceptions.RequestException:
            pass

        raw_lang = details.get("original_language") or movie.get("original_language", "en")
        lang_map = {
            "hi": "Hindi",
            "te": "Telugu",
            "ta": "Tamil",
            "ml": "Malayalam",
            "kn": "Kannada",
            "en": "English",
            "ko": "Korean",
            "ja": "Japanese",
            "es": "Spanish",
            "fr": "French",
        }

        vote_avg = details.get("vote_average") if details.get("vote_average") is not None else movie.get("vote_average", 0.0)
        vote_cnt = details.get("vote_count") if details.get("vote_count") is not None else movie.get("vote_count", 0)
        popularity = details.get("popularity") if details.get("popularity") is not None else movie.get("popularity", 0.0)
        release_date = details.get("release_date") or movie.get("release_date", "")

        return {
            "tmdb_id": movie_id,
            "title": details.get("title") or movie.get("title", ""),
            "original_title": details.get("original_title") or movie.get("original_title", ""),
            "original_language": raw_lang,
            "language": lang_map.get(raw_lang, raw_lang.title()),
            "overview": details.get("overview") or movie.get("overview", ""),
            "release_year": int(release_date[:4]) if release_date and len(release_date) >= 4 else None,
            "release_date": release_date,
            "duration_minutes": runtime,
            "vote_average": round(float(vote_avg), 1),
            "vote_count": int(vote_cnt),
            "popularity": round(float(popularity), 1),
            "poster": (
                TMDB_IMAGE_BASE + (details.get("poster_path") or movie.get("poster_path", ""))
                if (details.get("poster_path") or movie.get("poster_path")) else ""
            ),
            "backdrop": (
                TMDB_BACKDROP_BASE + (details.get("backdrop_path") or movie.get("backdrop_path", ""))
                if (details.get("backdrop_path") or movie.get("backdrop_path")) else ""
            ),
            "genre_ids": genre_ids,
            "tmdb_genres": details.get("genres", []),
            "tagline": tagline,
            "trailer_url": trailer_url
        }

    except requests.exceptions.RequestException:
        return None