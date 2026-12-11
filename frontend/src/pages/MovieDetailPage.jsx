import React, { useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Star, BookmarkCheck, Edit3, Trash2, MessageSquare, Share2, Play, ListPlus, Eye, AlertTriangle, ShieldAlert, Loader2 } from 'lucide-react';
import { useMovies, RATING_LEVELS } from '../context/useMovies';
import { useAuth } from '../context/useAuth';
import { ReviewModal } from '../components/ReviewModal';
import { RatingMeter } from '../components/RatingMeter';
import { MovieCard } from '../components/MovieCard';

export const MovieDetailPage = ({ movieId: propMovieId, onBack: propOnBack, onSelectMovie: propOnSelectMovie }) => {
  const { id: paramId } = useParams();
  const navigate = useNavigate();
  const movieId = propMovieId || paramId;
  const onBack = propOnBack || (() => navigate('/movies'));
  const onSelectMovie = propOnSelectMovie || ((id) => {
    navigate(`/movies/${id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  const {
    movies,
    genres,
    isWatched,
    toggleWatch, accountReady,
    getMovieReviews,
    getMovieRatingStats,
    deleteReview,
    deleteMovie,
    openTrailer,
    openAddToPlaylist,
    showToast
  } = useMovies();
  const { currentUser, isAdmin } = useAuth();
  const [params, setParams] = useSearchParams();
  const isReviewModalOpen = Boolean(currentUser && params.get('review') === '1');
  const openReview = () => {
    const next = new URLSearchParams(params);
    next.set('review', '1');
    if (currentUser) setParams(next, { replace: true });
    else navigate('/login', { state: { from: `/movies/${movieId}?${next}` } });
  };
  const closeReview = () => {
    const next = new URLSearchParams(params);
    next.delete('review');
    setParams(next, { replace: true });
  };
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState({});

  const movie = movies.find(m => m.id === Number(movieId) || String(m.id) === String(movieId));

  if (!movie) {
    return (
      <div className="app-container" style={{ padding: '60px 0', textAlign: 'center' }}>
        <h2>Movie not found</h2>
        <button onClick={onBack} className="btn btn-primary" style={{ marginTop: '20px' }}>
          Back to catalog
        </button>
      </div>
    );
  }

  const backdrop = (movie.backdrop || movie.poster || '').replace('image.tmdb.org/t/p/original/', 'image.tmdb.org/t/p/w1280/');
  const watched = isWatched(movie.id);
  const reviews = getMovieReviews(movie.id);
  const ratingStats = getMovieRatingStats(movie.id);
  const userReview = currentUser ? reviews.find(r => r.user_id === currentUser.id) : null;
  const movieGenres = movie.genres?.map(gId => genres.find(g => g.id === gId)?.name).filter(Boolean) || [];

  const toggleSpoilerReveal = (reviewId) => {
    setRevealedSpoilers(prev => ({
      ...prev,
      [reviewId]: !prev[reviewId]
    }));
  };

  // Similar movies
  const similarMovies = movies
    .filter(m => m.id !== movie.id && m.genres?.some(g => movie.genres?.includes(g)))
    .slice(0, 4);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Movie link copied to clipboard!');
    } catch { showToast('Could not copy the movie link.', 'error'); }
  };

  const handleDeleteMovie = async () => {
    if (!isAdmin) {
      showToast('Permission denied. Only admins can delete movies.', 'error');
      return;
    }
    setIsDeleting(true);
    try {
      const ok = await deleteMovie(movie.id);
      if (ok) {
        setIsDeleteModalOpen(false);
        onBack();
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="film-page">
      <section className="film-hero" style={movie.poster ? { backgroundImage: `url("${movie.poster}")` } : undefined}>
        {backdrop && <img key={backdrop} className="film-backdrop" src={backdrop} fetchPriority="high" alt="" onError={event => { event.currentTarget.hidden = true; }} />}
        <div className="app-container hero-tools">
          <button onClick={onBack} className="hero-tool"><ArrowLeft size={16}/> Back</button>
          <button onClick={handleShare} className="hero-tool"><Share2 size={16}/> Share</button>
        </div>
        <button className="hero-play" aria-label={movie.trailer_url ? 'Watch Official Trailer' : 'Search for trailer'} onClick={() => openTrailer(movie)}>
          <Play size={26} fill="currentColor"/>
        </button>
      </section>
      <div className="app-container film-body">
        <section className="film-heading">
          {movie.poster && <img className="film-poster" src={movie.poster} alt={movie.title + ' poster'}/>}
          <div className="film-identity"><p className="film-meta">{['Movie', movie.release_year, movie.duration_minutes && movie.duration_minutes + ' min', movie.language].filter(Boolean).join(' · ')}</p>
            <h1>{movie.title}</h1>
            {movie.original_title && movie.original_title !== movie.title && <p>{movie.original_title}</p>}
            <p>{movieGenres.join(' · ')}</p>
            {movie.vote_count > 0 && <span className="tmdb-score"><Star size={15} fill="currentColor"/> {Number(movie.vote_average).toFixed(1)} / 10 · TMDb</span>}
          </div>
          <div className="film-actions">
            <button className="btn btn-primary" disabled={!accountReady} onClick={() => toggleWatch(movie.id)}>{watched ? <BookmarkCheck size={18}/> : <Eye size={18}/>} {watched ? 'Watched' : 'Mark as watched'}</button>
            <button className="btn btn-secondary" title="Save to Playlist" onClick={() => openAddToPlaylist(movie)}><ListPlus size={16}/> Playlist</button>
            <button className="btn btn-secondary" onClick={openReview}><Edit3 size={16}/>{!currentUser ? 'Sign in to review' : userReview ? 'Edit Your Review' : 'Rate & Review Movie'}</button>
            {isAdmin && <button className="btn btn-danger" onClick={() => setIsDeleteModalOpen(true)}><Trash2 size={14}/> Delete Movie</button>}
          </div>
        </section>
        <section className="film-synopsis"><h2>Synopsis</h2>
          {movie.tagline && <p className="film-tagline">{movie.tagline}</p>}
          <p>{movie.overview || 'No synopsis available for this title.'}</p>
          {movie.streaming_on?.length > 0 && <p className="film-meta">Streaming on {movie.streaming_on.join(' · ')}</p>}
        </section>
        <RatingMeter stats={ratingStats}/>
        <div className="film-reviews">
        {/* Reviews Stream */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={20} color="var(--primary)" /> Community Reviews ({reviews.length})
            </h3>
          </div>

          {reviews.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {reviews.map((rev) => {
                const isAuthor = currentUser?.id === rev.user_id;
                const ratObj = RATING_LEVELS.find(r => r.value === rev.rating) || RATING_LEVELS[2];
                const isSpoilerHidden = rev.contains_spoiler && !revealedSpoilers[rev.id] && !isAuthor;

                return (
                  <div
                    key={rev.id}
                    className="glass-card"
                    style={{
                      padding: '20px',
                      borderLeft: `4px solid ${ratObj.color}`,
                      position: 'relative'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '50%',
                            background: 'var(--bg-surface-elevated)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            color: 'var(--primary)',
                            overflow: 'hidden'
                          }}
                        >
                          {rev.user_avatar ? (
                            <img src={rev.user_avatar} alt={rev.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            rev.username[0]?.toUpperCase()
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                            {rev.username} {isAuthor && <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: 500 }}>(You)</span>}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {new Date(rev.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          className="badge"
                          style={{
                            background: `${ratObj.color}22`,
                            color: ratObj.color,
                            border: `1px solid ${ratObj.color}55`,
                            fontWeight: 700
                          }}
                        >
                          <Star size={11} fill={ratObj.color} /> {ratObj.label} ({rev.rating}/5)
                        </span>

                        {isAuthor && (
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              onClick={openReview}
                              className="btn btn-ghost"
                              style={{ width: '28px', height: '28px', padding: 0 }}
                              title="Edit review"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => deleteReview(rev.id)}
                              className="btn btn-danger btn-sm"
                              style={{ width: '28px', height: '28px', padding: 0 }}
                              title="Delete review"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Spoiler Protected Review Text */}
                    {rev.review_text ? (
                      isSpoilerHidden ? (
                        <div
                          style={{
                            position: 'relative',
                            marginTop: '10px',
                            padding: '16px',
                            background: 'rgba(244, 63, 94, 0.08)',
                            border: '1px dashed rgba(244, 63, 94, 0.4)',
                            borderRadius: 'var(--radius-md)',
                            textAlign: 'center'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#fb7185', fontWeight: 700, fontSize: '0.9rem', marginBottom: '6px' }}>
                            <AlertTriangle size={18} /> Spoiler Warning
                          </div>
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.82rem', marginBottom: '10px' }}>
                            This review contains key plot points or ending revelations.
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleSpoilerReveal(rev.id)}
                            className="btn btn-secondary btn-sm"
                            style={{ borderRadius: 'var(--radius-sm)', borderColor: 'rgba(244, 63, 94, 0.4)', color: '#fb7185' }}
                          >
                            <Eye size={14} /> Reveal Spoiler
                          </button>
                        </div>
                      ) : (
                        <div style={{ marginTop: '8px' }}>
                          {rev.contains_spoiler && (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: '#fb7185', fontWeight: 700, marginBottom: '4px' }}>
                              <AlertTriangle size={12} /> Contains Spoilers:
                            </div>
                          )}
                          <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.5 }}>
                            {rev.review_text}
                          </p>
                        </div>
                      )
                    ) : (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        No written commentary provided with this rating.
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="glass-panel" style={{ padding: '36px', textAlign: 'center' }}>
              <MessageSquare size={36} color="var(--text-muted)" style={{ opacity: 0.4, marginBottom: '12px' }} />
              <h4>No Reviews Yet</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '18px' }}>
                Be the first to share your verdict on "{movie.title}"!
              </p>
              <button onClick={openReview} className="btn btn-primary btn-sm">
                <Edit3 size={15} /> {currentUser ? 'Write a Review' : 'Sign in to review'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Similar Movies Carousel */}
      {similarMovies.length > 0 && (
        <div style={{ marginTop: '40px' }}>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '20px' }}>
            More in this Genre
          </h3>
          <div className="movie-grid">
            {similarMovies.map(m => (
              <MovieCard key={m.id} movie={m} onSelectMovie={onSelectMovie} />
            ))}
          </div>
        </div>
      )}

      {/* Review Dialog */}
      {isReviewModalOpen && <ReviewModal
        movie={movie}
        isOpen={isReviewModalOpen}
        onClose={closeReview}
        existingReview={userReview}
      />}

      {/* Delete Movie Confirmation Modal (Admin Only) */}
      {isDeleteModalOpen && (
        <div className="modal-overlay" onClick={() => !isDeleting && setIsDeleteModalOpen(false)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: '480px',
              padding: '28px',
              textAlign: 'center',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              background: 'var(--bg-surface-elevated)'
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: 'var(--radius-sm)',
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#ef4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px'
              }}
            >
              <ShieldAlert size={28} />
            </div>

            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '8px' }}>
              Delete Movie?
            </h3>

            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', lineHeight: 1.5, marginBottom: '24px' }}>
              Are you sure you want to permanently delete <strong style={{ color: 'var(--text-primary)' }}>"{movie.title}"</strong> from WatchWise?
              This will remove all associated reviews and playlist entries.
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={isDeleting}
                className="btn btn-secondary"
                style={{ minWidth: '110px' }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteMovie}
                disabled={isDeleting}
                className="btn btn-danger"
                style={{ minWidth: '130px' }}
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    <span>Confirm Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
