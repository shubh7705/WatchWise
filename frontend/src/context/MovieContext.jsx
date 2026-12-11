import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { collection, request } from '../services/api';

import { MovieContext } from './useMovies';

export const MovieProvider = ({ children }) => {
  const { currentUser } = useAuth();

  const [movies, setMovies] = useState([]);
  const [genres, setGenres] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      collection('/movies/', 'movies'), request('/genres/'),
      collection('/reviews/', 'reviews'), collection('/playlists/', 'playlists'),
    ]).then(([catalog, categories, ratings, lists]) => {
      if (!active) return;
      setMovies(catalog); setGenres(categories.genres); setReviews(ratings); setPlaylists(lists);
      setCatalogReady(true);
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [attempt]);

  if (error) return <p role="alert">{error} <button onClick={() => { setError(''); setAttempt(a => a + 1); }}>Retry</button></p>;
  const catalog = { movies, setMovies, genres, setGenres, reviews, setReviews, playlists, setPlaylists };
  return <AccountMovies key={currentUser?.id ?? 'guest'} catalog={catalog} catalogReady={catalogReady}
    currentUser={currentUser}>{children}</AccountMovies>;
};

function AccountMovies({ children, catalog, catalogReady, currentUser }) {
  const { movies, setMovies, genres, setGenres, reviews, setReviews, playlists, setPlaylists } = catalog;
  const { pathname } = useLocation();
  const [clubs, setClubs] = useState([]);
  const [watchHistory, setWatchHistory] = useState([]);
  const [accountReady, setAccountReady] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const userId = currentUser?.id;
  useEffect(() => {
    let active = true;
    Promise.all([collection('/clubs/', 'clubs'), userId ? request('/watchlist/') : { history: [] }])
      .then(([groups, watch]) => {
        if (!active) return;
        setClubs(groups); setWatchHistory(watch.history); setAccountReady(true);
      }).catch(error => { if (active) setLoadError(error.message); });
    return () => { active = false; };
  }, [userId, attempt]);

  // UI state
  const [selectedGenre, setSelectedGenre] = useState(null);
  const [sortBy, setSortBy] = useState('recommended');
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('watchwise_theme') || 'dark';
  });
  const [toast, setToast] = useState(null);

  // Modals & Overlay state
  const [activeTrailer, setActiveTrailer] = useState(null); // { title, url }
  const [isPlaylistModalOpen, setIsPlaylistModalOpen] = useState(false);
  const [playlistTargetMovie, setPlaylistTargetMovie] = useState(null);


  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('watchwise_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const openTrailer = (movie) => {
    if (movie.trailer_url) {
      setActiveTrailer({ title: movie.title, url: movie.trailer_url });
    } else {
      showToast(`Searching YouTube for "${movie.title}" Official Trailer...`, 'info');
      const fallbackUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(movie.title + ' Official Trailer')}`;
      window.open(fallbackUrl, '_blank');
    }
  };

  const closeTrailer = () => {
    setActiveTrailer(null);
  };

  const openAddToPlaylist = (movie) => {
    if (!currentUser) {
      showToast('Please sign in to manage playlists', 'error');
      return;
    }
    setPlaylistTargetMovie(movie);
    setIsPlaylistModalOpen(true);
  };

  // Movie Ratings & Reviews helpers
  const getMovieReviews = (movieId) => {
    return reviews.filter(r => r.movie_id === Number(movieId));
  };

  const getMovieRatingStats = (movieId) => {
    const movieReviews = getMovieReviews(movieId);
    if (!movieReviews.length) {
      return { average: null, count: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
    }
    const sum = movieReviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = (sum / movieReviews.length).toFixed(1);
    
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    movieReviews.forEach(r => {
      if (distribution[r.rating] !== undefined) {
        distribution[r.rating] += 1;
      }
    });

    return {
      average: parseFloat(avg),
      count: movieReviews.length,
      distribution
    };
  };

  async function confirmed(path, method, data, apply, message) {
    try {
      const result = await request(path, method, data);
      apply(result);
      if (message) showToast(message);
      return result;
    } catch (error) {
      showToast(error.message, 'error');
      return null;
    }
  }

  function put(setRows, row) {
    setRows(rows => rows.some(item => item.id === row.id)
      ? rows.map(item => item.id === row.id ? { ...item, ...row } : item)
      : [row, ...rows]);
  }

  const addOrUpdateReview = ({ movieId, rating, reviewText, containsSpoiler }) =>
    confirmed('/reviews/', 'POST', { movie_id: movieId, rating, review_text: reviewText, contains_spoiler: containsSpoiler },
      ({ review }) => put(setReviews, review), 'Review saved.');
  const deleteReview = id => confirmed(`/reviews/${id}/`, 'DELETE', undefined,
    () => setReviews(rows => rows.filter(r => r.id !== id)), 'Review removed.');

  const isWatched = id => watchHistory.some(row => row.movie_id === Number(id));
  const toggleWatch = id => confirmed('/watchlist/', 'POST', { movie_id: id, watched: !isWatched(id) },
    ({ history }) => setWatchHistory(history), 'Watch history updated.');

  const createPlaylist = async data => (await confirmed('/playlists/', 'POST', data,
    ({ playlist }) => put(setPlaylists, playlist), 'Playlist created.'))?.playlist;
  const setPlaylistMovie = (id, movieId, present) => confirmed(`/playlists/${id}/toggle-movie/`, 'POST',
    { movie_id: movieId, present }, ({ playlist }) => put(setPlaylists, playlist), 'Playlist updated.');
  const addMovieToPlaylist = (id, movieId) => setPlaylistMovie(id, movieId, true);
  const removeMovieFromPlaylist = (id, movieId) => setPlaylistMovie(id, movieId, false);
  const deletePlaylist = id => confirmed(`/playlists/${id}/`, 'DELETE', undefined,
    () => setPlaylists(rows => rows.filter(p => p.id !== id)), 'Playlist deleted.');

  const addMovie = async data => (await confirmed('/movies/', 'POST', data,
    ({ movie, genres: categories }) => {
      put(setMovies, movie);
      setGenres(rows => [...rows, ...categories.filter(g => !rows.some(row => row.id === g.id))]);
    }, 'Movie saved.'))?.movie;
  const deleteMovie = id => confirmed(`/movies/${id}/`, 'DELETE', undefined, () => {
    setMovies(rows => rows.filter(m => m.id !== id));
    setReviews(rows => rows.filter(r => r.movie_id !== id));
    setWatchHistory(rows => rows.filter(w => w.movie_id !== id));
    setPlaylists(rows => rows.map(p => ({ ...p, movies: p.movies.filter(m => m !== id) })));
  }, 'Movie deleted.');

  async function fetchTmdbMovie(title, year) {
    try {
      const params = new URLSearchParams({ title, year: year || '' });
      const movie = await request('/tmdb/search/?' + params);
      return { ...movie, genres: genres.filter(g => movie.genre_ids.includes(g.tmdb_id)).map(g => g.id) };
    } catch (error) {
      showToast(error.message, 'error');
      return null;
    }
  }

  const createClub = async data => (await confirmed('/clubs/', 'POST', { ...data, avatar: data.banner },
    ({ club }) => put(setClubs, club), 'Club created.'))?.club;
  const joinClub = id => confirmed(`/clubs/${id}/join/`, 'POST',
    { joined: !clubs.find(c => c.id === id)?.is_member }, ({ club }) => put(setClubs, club), 'Membership updated.');

  const postFields = posts => ({ posts, post_count: posts.length });
  const updatePosts = (id, update) => setClubs(rows => rows.map(c =>
    c.id === id ? { ...c, ...postFields(update(c.posts || [])) } : c));
  const loadPosts = useCallback(async (id, active) => {
    try {
      const posts = await collection(`/clubs/${id}/posts/`, 'posts');
      if (active()) updatePosts(id, () => posts);
    } catch (error) {
      if (active()) setToast({ message: error.message, type: 'error', id: Date.now() });
    }
  }, []);
  const addClubPost = (id, data) => confirmed(`/clubs/${id}/posts/`, 'POST', data,
    ({ post }) => updatePosts(id, rows => [post, ...rows]), 'Post published.');
  const addClubComment = (id, postId, text) => confirmed(`/clubs/${id}/posts/${postId}/comments/`, 'POST', { text },
    ({ comment }) => updatePosts(id, rows => rows.map(p => p.id === postId ? { ...p, comments: [...p.comments, comment] } : p)),
    'Comment added.');
  const likeClubPost = (id, postId) => confirmed(`/clubs/${id}/posts/${postId}/likes/`, 'POST', {},
    ({ likes }) => updatePosts(id, rows => rows.map(p => p.id === postId ? { ...p, likes } : p)));

  if (!catalogReady) return <p role="status">Loading movies…</p>;
  const needsAccountData = /^\/(clubs|profile)(\/|$)/.test(pathname);
  const retry = <p role="alert">{loadError} <button onClick={() => { setLoadError(''); setAttempt(a => a + 1); }}>Retry</button></p>;
  if (needsAccountData && !accountReady) return loadError ? retry : <p role="status">Loading account data…</p>;

  return (
    <MovieContext.Provider value={{
      movies,
      genres,
      reviews,
      watchHistory,
      accountReady,
      clubs,
      playlists,
      selectedGenre,
      setSelectedGenre,
      sortBy,
      setSortBy,
      theme,
      toggleTheme,
      toast,
      showToast,
      activeTrailer,
      openTrailer,
      closeTrailer,
      isPlaylistModalOpen,
      setIsPlaylistModalOpen,
      playlistTargetMovie,
      openAddToPlaylist,
      createPlaylist,
      addMovieToPlaylist,
      removeMovieFromPlaylist,
      deletePlaylist,
      getMovieReviews,
      getMovieRatingStats,
      addOrUpdateReview,
      deleteReview,
      isWatched,
      toggleWatch,
      addMovie,
      deleteMovie,
      fetchTmdbMovie,
      joinClub,
      createClub,
      loadPosts,
      addClubPost,
      addClubComment,
      likeClubPost
    }}>
      {loadError && retry}
      {children}
    </MovieContext.Provider>
  );
};
