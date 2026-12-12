# 🎬 WatchWise

WatchWise is a full-stack movie discovery, review, and community platform featuring personalized recommendations, TMDb integration, and interactive clubs.

## 🛠 Technologies Used

* **Frontend:** React.js, Vite, Lucide Icons, Canvas Confetti, Modern CSS Design System (Glassmorphism & Cinema Dark/Light themes)
* **Backend:** Python, Django, SQLite / PostgreSQL, Django REST framework
* **External APIs:** The Movie Database (TMDb) API Integration

## ✨ Features

* Browse and explore movies with live TMDb search & auto-fill
* Add reviews and ratings with spoiler warnings
* Personalized movie recommendations tailored to your watch history
* Community discussion forums & movie clubs
* User authentication, user profiles & Role-Based Access Control (Admin-only movie management)
* Light and Dark cinema themes

## 📁 Project Structure

```text
WatchWise/
├── backend/                  # Django REST API Backend
│   ├── WatchWise/            # Project configuration & settings
│   ├── accounts/             # Authentication, profile & RBAC
│   ├── movies/               # Movies, TMDb sync & recommendations
│   ├── reviews/              # Reviews & ratings
│   ├── groups/               # Community clubs & discussions
│   ├── media/                # Uploaded movie posters & avatars
│   ├── manage.py             # Django management script
│   └── requirements.txt      # Python dependencies
├── frontend/                 # React.js + Vite Single Page Application
│   ├── src/
│   │   ├── components/       # Reusable UI components & modals
│   │   ├── context/          # MovieContext, AuthContext, ThemeContext
│   │   ├── pages/            # App pages (Home, MovieDetail, Clubs, etc.)
│   │   ├── services/         # Axios API client & endpoints
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## ⚙️ Development Process

1. Designed relational database models and application architecture.
2. Built modular Django apps for movies, reviews, accounts, and discussion clubs.
3. Implemented JWT/session authentication, permissions, and RBAC.
4. Integrated TMDb API for comprehensive movie metadata, trailers, and ratings.
5. Developed high-performance React + Vite frontend with glassmorphism UI.
6. Added personalized recommendations, watchlist, and interactive community features.

## 🚀 Future Improvements

* PostgreSQL migration for production
* Redis caching for faster response times
* Elasticsearch-powered search
* Real-time discussions using WebSockets
* Hybrid recommendation system

## ▶️ Run Locally

```bash
git clone https://github.com/shubh7705/watchwise.git
cd watchwise
```

### Configuration

Copy `.env.example` to `.env` in the project root. Generate a unique `SECRET_KEY`
with `python -c "import secrets; print(secrets.token_urlsafe(64))"`. Configure
`DATABASE_URL` for PostgreSQL and `TMDB_API_KEY` for optional staff autofill.
For HTTPS deployments set `COOKIE_SECURE=True` and list the public hostname in
`ALLOWED_HOSTS`. Prefer serving the frontend and API from the same origin.
For a trusted reverse proxy that terminates HTTPS, set the external HTTPS origin
in `CSRF_TRUSTED_ORIGINS`. Keep the root environment file private.

### Run locally

From `backend`, install `requirements.txt` in a virtual environment, then run
`python manage.py migrate` and `python manage.py collectstatic --noinput`.
Start the API with `python -m waitress --listen=127.0.0.1:8000 WatchWise.wsgi:application`.
The local preview reuses database connections across requests. Restart it after backend code changes. Use
`python manage.py provision_catalog_owner` to reserve the sole movie creator,
`shubh7705`. For a newly provisioned account, set a private password interactively
with `python manage.py changepassword shubh7705`. For an existing account, verify
its owner before passing its numeric ID via `--existing-user-id`.
Public signup creates regular accounts.
Optional demo data is available via `python manage.py seed_data`.

From `frontend`, run `npm ci` and `npm run dev`. Open
`http://localhost:5173`. Vite forwards API requests to Django on port 8000.

### Vercel frontend and Render backend

Vercel can build from the repository root or from `frontend`. Both configurations
build the SPA in Vercel mode, where the API path is `/api`, and forward API and
media requests to Render. Deploy the latest `main` commit to Production to apply
changes to the frontend and its proxy rules.
For Google sign-in, register the Vercel origin in Google Identity Services and
set the full public web client ID as `GOOGLE_CLIENT_ID` on Render. Django
provides it to the login and signup pages through the session API. Existing users
can link Google from their profile by confirming their WatchWise password.
On Render, set `CSRF_TRUSTED_ORIGINS=https://watch-wise.vercel.app` and
`COOKIE_SECURE=True`. Django includes Render's assigned hostname in
`ALLOWED_HOSTS` automatically.

### Containers

Run `docker compose up --build` with the root environment file in place.
The frontend is available on ports 5173 and 80. The root Dockerfile also serves
the SPA and API together on port 8000. Both backends run Django migrations at startup.
When reusing an existing Compose SQLite data volume, its database is now
mounted at `/app/data/db.sqlite3`. PostgreSQL deployments use `DATABASE_URL`.

### SQLite transfer

After applying the Django schema migrations to PostgreSQL, back up the destination.
Run `python backend/migrate_sqlite_to_postgres.py path/to/db.sqlite3` for a
transactional import of application data, profiles and Django authorization
relationships. Use a distinct `--source-name` for each independent SQLite source
and reuse that name for retries. Imported records retain their source timestamps.
Copy uploaded files alongside the database migration to preserve profile image paths.

### Tests

From `backend`, run `python manage.py test` with a development database.
From `frontend`, run `npm run lint` and `npm run build`.

## 🌐 Live Demo

https://watchwise-k07t.onrender.com/movies/

> Hosted on Render's free tier, so the initial load may take a few seconds.
