import React, { useState } from 'react';
import { X, Send, Trash2, AlertTriangle } from 'lucide-react';
import { useMovies, RATING_LEVELS } from '../context/useMovies';
import { useAuth } from '../context/useAuth';

export const ReviewModal = ({ movie, isOpen, onClose, existingReview }) => {
  const { addOrUpdateReview, deleteReview } = useMovies();
  const { currentUser } = useAuth();

  const [rating, setRating] = useState(existingReview?.rating || 4);
  const [reviewText, setReviewText] = useState(existingReview?.review_text || '');
  const [containsSpoiler, setContainsSpoiler] = useState(existingReview?.contains_spoiler || false);


  const [pending, setPending] = useState(null);

  if (!isOpen || !movie) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser || pending) return;
    setPending('save');
    const success = await addOrUpdateReview({
      movieId: movie.id,
      rating,
      reviewText,
      containsSpoiler
    });
    setPending(null);
    if (success) {
      onClose();
    }
  };

  const handleDelete = async () => {
    if (existingReview && !pending) {
      setPending('delete');
      const success = await deleteReview(existingReview.id);
      setPending(null);
      if (success) onClose();
    }
  };

  const selectedRatingObj = RATING_LEVELS.find(r => r.value === rating) || RATING_LEVELS[3];

  return (
    <div className="modal-overlay" onClick={pending ? undefined : onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '520px', padding: '28px' }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>
              {existingReview ? 'Edit Review & Rating' : 'Rate & Review'}
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              {movie.title} ({movie.release_year})
            </p>
          </div>
          <button disabled={!!pending}
            aria-label="Close review" onClick={pending ? undefined : onClose}
            className="btn btn-secondary"
            style={{ width: '36px', height: '36px', padding: 0, borderRadius: 'var(--radius-sm)' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <fieldset disabled={!!pending} className="rating-picker">
            <legend>Your rating</legend>
            {RATING_LEVELS.map(level => <label key={level.value} style={{ '--verdict-color':level.color }}>
              <input type="radio" name="rating" value={level.value} checked={rating === level.value}
                onChange={() => setRating(level.value)} />
              <span><i/>{level.label}</span>
            </label>)}
            <p>{selectedRatingObj.description}</p>
          </fieldset>

          {/* Written Review */}
          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="review-text" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '8px' }}>
              Your Review & Thoughts (Optional)
            </label>
            <textarea disabled={!!pending} id="review-text"
              className="input-modern"
              rows={4}
              placeholder="What did you love or dislike about this movie? Any standout performances or scenes?"
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Spoiler Protection Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px', background: 'var(--bg-surface-elevated)', padding: '10px 14px', borderRadius: 'var(--radius-md)' }}>
            <input
              disabled={!!pending} type="checkbox"
              id="spoilerCheck"
              checked={containsSpoiler}
              onChange={(e) => setContainsSpoiler(e.target.checked)}
              style={{ accentColor: '#f43f5e', cursor: 'pointer', width: '16px', height: '16px' }}
            />
            <label htmlFor="spoilerCheck" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem', fontWeight: 600, color: containsSpoiler ? '#f43f5e' : 'var(--text-secondary)', cursor: 'pointer' }}>
              <AlertTriangle size={15} color={containsSpoiler ? '#f43f5e' : 'var(--text-muted)'} />
              <span>Contains Spoilers (Will blur text for other users until clicked)</span>
            </label>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            {existingReview ? (
              <button disabled={!!pending}
                type="button"
                onClick={handleDelete}
                className="btn btn-danger btn-sm"
                style={{ borderRadius: 'var(--radius-md)' }}
              >
                <Trash2 size={16} /> {pending === 'delete' ? 'Deleting…' : 'Delete Review'}
              </button>
            ) : <div />}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button disabled={!!pending}
                type="button"
                onClick={pending ? undefined : onClose}
                className="btn btn-secondary"
                style={{ borderRadius: 'var(--radius-md)' }}
              >
                Cancel
              </button>
              <button disabled={!!pending}
                type="submit"
                className="btn btn-primary"
                style={{ borderRadius: 'var(--radius-md)' }}
              >
                <Send size={16} />
                <span>{pending === 'save' ? 'Saving…' : existingReview ? 'Update' : 'Publish Review'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
