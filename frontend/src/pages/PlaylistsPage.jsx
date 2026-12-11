import { useSearchParams } from 'react-router-dom';
import React, { useState } from 'react';
import { Plus, Film, Trash2, Share2 } from 'lucide-react';
import { useMovies } from '../context/useMovies';
import { useAuth } from '../context/useAuth';
import { MovieCard } from '../components/MovieCard';

export const PlaylistsPage = ({ onSelectMovie }) => {
  const { playlists, movies, deletePlaylist, createPlaylist, showToast } = useMovies();
  const { currentUser } = useAuth();

  const [params, setParams] = useSearchParams();
  const selectedPlaylistId = params.get('id');
  const setSelectedPlaylistId = id => setParams({ id: String(id) });
  const [isCreating, setIsCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const activePlaylist = selectedPlaylistId ? playlists.find(p => p.id === Number(selectedPlaylistId)) : playlists[0];
  const playlistMovies = activePlaylist
    ? activePlaylist.movies?.map(id => movies.find(m => m.id === id)).filter(Boolean)
    : [];

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    const newP = await createPlaylist({ title, description });
    if (newP) {
      setSelectedPlaylistId(newP.id);
      setTitle('');
      setDescription('');
      setIsCreating(false);
    }
  };

  const handleShare = async () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('id', activePlaylist.id);
      await navigator.clipboard.writeText(url.href);
      showToast('Playlist link copied to clipboard!');
    } catch { showToast('Could not copy the playlist link.', 'error'); }
  };

  return (
    <div className="app-container" style={{ paddingBottom: '80px' }}>
      <div className="library-heading"><h1>Playlists</h1>
        <button
          onClick={() => setIsCreating(!isCreating)}
          className="btn btn-primary btn-lg"
          style={{ borderRadius: 'var(--radius-sm)' }}
        >
          <Plus size={18} /> Create Playlist
        </button>
      </div>

      {/* Create Playlist Form Drawer */}
      {isCreating && (
        <div className="glass-card" style={{ padding: '24px', marginBottom: '32px', border: '1px solid var(--border-focus)', animation: 'fadeIn 0.2s ease-out' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '16px' }}>New Curated Playlist</h3>
          <form onSubmit={handleCreate}>
            <div className="playlist-form-fields">
              <input
                type="text"
                placeholder="Playlist Title (e.g. 90s Nostalgia, Unpredictable Thrillers)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-modern"
                required
              />
              <input
                type="text"
                placeholder="Short Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-modern"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" onClick={() => setIsCreating(false)} className="btn btn-secondary btn-sm">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm">
                Publish Playlist
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Layout: Left Playlists Sidebar + Right Active Movies Grid */}
      <div className="sidebar-grid" style={{ alignItems: 'start' }}>
        {/* Playlists Directory Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h2 className="directory-heading">All playlists <small>{playlists.length}</small></h2>
          {playlists.map(pl => <button key={pl.id} aria-pressed={activePlaylist?.id === pl.id}
            className="collection-item" onClick={() => setSelectedPlaylistId(pl.id)}>
            {pl.cover ? <img src={pl.cover} alt=""/> : <Film size={28}/>}
            <span><strong>{pl.title}</strong><small>{pl.movies.length} titles · @{pl.created_by_name}</small></span>
          </button>)}
        </div>

        {/* Active Playlist Movies Viewer */}
        {activePlaylist ? (
          <div>
            <div className="collection-banner" style={activePlaylist.cover ? { backgroundImage: `linear-gradient(95deg,rgba(10,8,15,.97),rgba(18,12,25,.72)),url("${activePlaylist.cover}")` } : undefined}>
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '4px' }}>
                  {activePlaylist.title}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '8px', maxWidth: '600px' }}>
                  {activePlaylist.description}
                </p>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Curated by @{activePlaylist.created_by_name} • {playlistMovies.length} titles
                </span>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={handleShare}
                  className="btn btn-secondary btn-sm"
                  style={{ borderRadius: 'var(--radius-sm)' }}
                >
                  <Share2 size={15} /> Share
                </button>

                {currentUser?.id === activePlaylist.created_by && (
                  <button
                    onClick={async () => { if (await deletePlaylist(activePlaylist.id)) setParams({}); }}
                    className="btn btn-danger btn-sm"
                    style={{ borderRadius: 'var(--radius-sm)' }}
                  >
                    <Trash2 size={15} /> Delete
                  </button>
                )}
              </div>
            </div>

            {/* Movies Grid in this playlist */}
            {playlistMovies.length > 0 ? (
              <div className="movie-grid">
                {playlistMovies.map(movie => (
                  <MovieCard key={movie.id} movie={movie} onSelectMovie={onSelectMovie} />
                ))}
              </div>
            ) : (
              <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
                <Film size={40} color="var(--text-muted)" style={{ opacity: 0.4, marginBottom: '12px' }} />
                <h3>No Movies In This Playlist Yet</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '6px' }}>
                  Browse the Explore tab and click "+ Save to Playlist" on any movie card to add titles!
                </p>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
