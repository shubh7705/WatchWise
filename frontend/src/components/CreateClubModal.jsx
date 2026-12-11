import React, { useState, useEffect, useRef } from 'react';
import { X, Users } from 'lucide-react';
import { useMovies } from '../context/useMovies';

export const CreateClubModal = ({ isOpen, onClose, onClubCreated }) => {
  const { createClub } = useMovies();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [banner, setBanner] = useState('');

  const dialogRef = useRef(null);
  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement;
    const dialog = dialogRef.current;
    dialog.showModal();
    dialog.querySelector('#club-name').focus();
    return () => {
      dialog.close();
      if (opener?.isConnected) opener.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const club = await createClub({
      name,
      description,
      banner
    });

    if (onClubCreated && club) {
      onClubCreated(club.id);
    }
    if (club) onClose();
  };

  return (
    <dialog ref={dialogRef} className="club-dialog" aria-labelledby="club-dialog-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '540px', padding: '28px' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2 id="club-dialog-title" style={{ fontSize: '1.35rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={22} color="var(--primary)" /> Start a Movie Club
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Create a community for discussions, recommendations, and reviews.
            </p>
          </div>
          <button
            aria-label="Close dialog"
            onClick={onClose}
            className="btn btn-secondary"
            style={{ width: '36px', height: '36px', padding: 0, borderRadius: 'var(--radius-sm)' }}
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="club-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Club Name
            </label>
            <input
              id="club-name"
              type="text"
              placeholder="e.g. Nolan Mindbenders, Anime Haven, Horror Society"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-modern"
              required
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="club-description" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Club Description
            </label>
            <textarea
              id="club-description"
              className="input-modern"
              rows={3}
              placeholder="What is this club about? What kinds of movies or directors do you discuss?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: '24px' }}>
            <label htmlFor="club-banner" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Banner Image URL (Optional)
            </label>
            <input
              id="club-banner"
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              className="input-modern"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              <Users size={16} /> Create Club
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};
