import React from 'react';
import { Bookmark, BookmarkCheck, Film, ListPlus } from 'lucide-react';
import { useMovies } from '../context/useMovies';

export const MovieCard = ({ movie, onSelectMovie }) => {
  const { genres, isWatched, toggleWatch, accountReady, openAddToPlaylist } = useMovies();
  const watched = isWatched(movie.id);
  const genre = genres.find(g => movie.genres?.includes(g.id))?.name;
  return (
    <article className="poster-card">
      <a className="poster-link movie-card-link" href={`/movies/${movie.id}`} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onSelectMovie(movie.id);
      }}>
        <div className="poster-frame">
          {movie.poster ? <img src={movie.poster} alt="" loading="lazy" /> : <Film aria-hidden="true" />}
        </div>
        <h3 title={movie.title}>{movie.title}</h3>
        <small>{[movie.release_year, genre || movie.language].filter(Boolean).join(' · ')}</small>
      </a>
      <div className="poster-actions">
        <button title="Add to Playlist" onClick={() => openAddToPlaylist(movie)}><ListPlus size={16} /></button>
        <button title={watched ? 'Remove from Watchlist' : 'Add to Watchlist'} disabled={!accountReady} onClick={() => toggleWatch(movie.id)}>
          {watched ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
        </button>
      </div>
    </article>
  );
};
