import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Star, Play, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMovies } from '../context/useMovies';
import { useAuth } from '../context/useAuth';

import { MovieCard } from '../components/MovieCard';

export const HomePage = ({ onSelectMovie }) => {
  const navigate = useNavigate();
  const { movies, genres, watchHistory, openTrailer } = useMovies();
  const { currentUser } = useAuth();


  // Get list of watched movie objects for the current user
  const watchedMovieIds = useMemo(() => {
    if (!currentUser) return [];
    return watchHistory
      .filter(w => w.user_id === currentUser.id)
      .map(w => w.movie_id);
  }, [watchHistory, currentUser]);

  const watchedMovies = useMemo(() => {
    return watchedMovieIds
      .map(id => movies.find(m => m.id === id))
      .filter(Boolean);
  }, [watchedMovieIds, movies]);

  // Compute favorite genre IDs from watched history
  const favoriteGenreIds = useMemo(() => {
    const genreCounts = {};
    watchedMovies.forEach(movie => {
      (movie.genres || []).forEach(gId => {
        genreCounts[gId] = (genreCounts[gId] || 0) + 1;
      });
    });
    // Sort genres by frequency
    return Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([gId]) => Number(gId));
  }, [watchedMovies]);

  // Favorite genre names for display
  const favoriteGenreNames = useMemo(() => {
    return favoriteGenreIds
      .slice(0, 3)
      .map(gId => genres.find(g => g.id === gId)?.name)
      .filter(Boolean);
  }, [favoriteGenreIds, genres]);

  // Personalized Recommended Movies (Unwatched movies matching favorite genres or high rating)
  const recommendedMovies = useMemo(() => {
    const unwatched = movies.filter(m => !watchedMovieIds.includes(m.id));

    if (favoriteGenreIds.length > 0) {
      // Score unwatched movies based on genre overlap and rating
      const scored = unwatched.map(m => {
        const movieGenres = m.genres || [];
        const matchCount = movieGenres.filter(g => favoriteGenreIds.includes(g)).length;
        const ratingScore = (m.vote_average || 0) / 2; // scale 0-5
        const popularityScore = Math.min((m.popularity || 0) / 50, 2);
        return {
          movie: m,
          score: matchCount * 3 + ratingScore + popularityScore
        };
      });

      scored.sort((a, b) => b.score - a.score);
      return scored.map(s => s.movie);
    }

    // Fallback if no watch history: show top-rated and featured movies
    return [...unwatched].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  }, [movies, watchedMovieIds, favoriteGenreIds]);

  // Most recent watched movie for "Because You Watched X" recommendation
  const lastWatchedMovie = watchedMovies[0] || null;
  const becauseYouWatched = useMemo(() => {
    if (!lastWatchedMovie) return [];
    const targetGenres = lastWatchedMovie.genres || [];
    return movies
      .filter(m => m.id !== lastWatchedMovie.id && !watchedMovieIds.includes(m.id))
      .filter(m => (m.genres || []).some(g => targetGenres.includes(g)))
      .slice(0, 4);
  }, [movies, lastWatchedMovie, watchedMovieIds]);

  // Top trending / critically acclaimed
  const topTrending = useMemo(() => {
    return [...movies]
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .slice(0, 10);
  }, [movies]);


  const [featureIndex, setFeatureIndex] = useState(0);
  const features = movies.filter(m => m.backdrop && m.trailer_url);
  const featured = features[featureIndex % features.length];
  const ranked = [...movies].filter(m => m.vote_count > 0).sort((a, b) => b.vote_average - a.vote_average).slice(0, 4);
  const shelf = (title, items) => items.length > 0 && (
    <section className="catalog-section">
      <h2>{title}</h2>
      <div className="poster-grid">{items.map(movie => <MovieCard key={movie.id} movie={movie} onSelectMovie={onSelectMovie} />)}</div>
    </section>
  );

  return <div className="discovery"><div className="app-container discovery-layout">
    <div className="discovery-main">
      <div className="section-heading"><h1><Flame />Trending now</h1>
        <button className="text-action" onClick={() => navigate('/explore')}>Explore all <ArrowUpRight size={16} /></button>
      </div>
      <div className="poster-grid">{topTrending.map(movie => <MovieCard key={movie.id} movie={movie} onSelectMovie={onSelectMovie} />)}</div>
      {shelf('Recommended for you', recommendedMovies.slice(0, 10))}
      {favoriteGenreNames.length > 0 && <p className="muted">Based on your interest in {favoriteGenreNames.join(', ')}.</p>}
      {lastWatchedMovie && shelf('More like ' + lastWatchedMovie.title, becauseYouWatched)}
      {shelf('Recently watched', watchedMovies.slice(0, 5))}
    </div>
    <aside className="discovery-rail">
      {featured && <section><div className="section-heading"><h2><Play />Trailer spotlight</h2>
        {features.length > 1 && <div className="rail-controls">
          <button aria-label="Previous trailer" onClick={() => setFeatureIndex(i => (i + features.length - 1) % features.length)}><ChevronLeft size={17}/></button>
          <button aria-label="Next trailer" onClick={() => setFeatureIndex(i => (i + 1) % features.length)}><ChevronRight size={17}/></button>
        </div>}
      </div>
      <button className="trailer-tile" onClick={() => openTrailer(featured)}>
        <img src={featured.backdrop} alt="" /><span className="trailer-play"><Play size={22} fill="currentColor"/></span>
        <span className="trailer-caption"><small>Watch trailer</small><strong>{featured.title}</strong></span>
      </button></section>}
      {ranked.length > 0 && <section><h2><Star />Top rated</h2><div className="rank-list">{ranked.map((m, i) =>
        <button key={m.id} className="rank-item" onClick={() => onSelectMovie(m.id)}>
          <span className="rank-number">{String(i + 1).padStart(2, '0')}</span>
          {m.poster && <img src={m.poster} alt="" />}<span><strong>{m.title}</strong><small>{[m.release_year,m.language].filter(Boolean).join(' · ')}</small></span>
          <b>{Number(m.vote_average).toFixed(1)}</b>
        </button>)}</div></section>}
    </aside>
  </div></div>;
};
