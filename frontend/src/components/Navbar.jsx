import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Compass, Users, BookmarkCheck, PlusCircle, Sun, Moon, Search, User, LogOut, ChevronDown, Sparkles, ListPlus } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useMovies } from '../context/useMovies';

export const Navbar = ({ onOpenAddMovie }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, logout, isAuthenticated, canAddMovies } = useAuth();
  const { theme, toggleTheme, showToast } = useMovies();
  const [showUserMenu, setShowUserMenu] = useState(false);


  const [navOpen, setNavOpen] = useState(false);

  const [guestSearch, setGuestSearch] = useState('');
  const inCatalog = ['/explore', '/movies'].includes(location.pathname.replace(/\/$/, ''));
  const query = new URLSearchParams(location.search).get('q') || '';
  const search = value => {
    const params = new URLSearchParams(value ? { q: value } : {});
    navigate({ pathname: inCatalog ? location.pathname : '/explore', search: params.toString() }, { replace: inCatalog });
    setNavOpen(false);
  };

  const currentTab = (() => {
    const p = location.pathname;
    if (p === '/' || p === '/home') return 'home';
    if (p.startsWith('/explore') || p.startsWith('/movies')) return 'explore';
    if (p.startsWith('/clubs')) return 'clubs';
    if (p.startsWith('/playlists')) return 'playlists';
    if (p.startsWith('/profile')) return 'profile';
    if (p === '/login') return 'login';
    if (p === '/signup') return 'signup';
    return 'home';
  })();

  const handleNavigate = (path) => {
    setNavOpen(false);
    setShowUserMenu(false);
    navigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 900,
        background: 'var(--bg-glass-strong)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border-subtle)',
        transition: 'all var(--transition-normal)'
      }}
    >
      <div
        className="app-container navbar-layout"
      >
        {/* Brand Logo */}
        <button type="button" className="navbar-brand" aria-label="WatchWise home"
          onClick={() => handleNavigate('/')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: 'pointer',
            userSelect: 'none',
            flexShrink: 0
          }}
        >
          <span className="brand-mark" aria-hidden="true"><i/><i/></span>
          <span className="brand-name">WatchWise</span>
        </button>

        {/* Search Bar */}
        <form role="search" onSubmit={event => {
          event.preventDefault();
          search(isAuthenticated ? query : guestSearch);
        }}
          style={{
            flex: 1,
            position: 'relative',
            display: 'flex',
            alignItems: 'center'
          }}
          className="navbar-search"
        >
          <Search
            size={18}
            color="var(--text-muted)"
            style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none'
            }}
          />
          <input
            aria-label="Search movies, genres and languages"
            type="search"
            placeholder="Search movies, genres, languages..."
            value={isAuthenticated ? query : guestSearch}
            onChange={event => {
              if (isAuthenticated) search(event.target.value);
              else setGuestSearch(event.target.value);
            }}
            className="input-modern"
            style={{
              paddingLeft: '42px',
              paddingRight: '14px',
              height: '38px',
              fontSize: '0.88rem',
              borderRadius: 'var(--radius-sm)'
            }}
          />
        </form>

        {/* Main Nav Links */}
        <nav id="primary-navigation" aria-label="Main navigation"
          className={navOpen ? 'primary-nav is-open' : 'primary-nav'}
          style={{
            alignItems: 'center', gap: '6px'
          }}
        >
          <button
            aria-label="Discover" onClick={() => handleNavigate('/')}
            className={`btn btn-sm ${currentTab === 'home' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ borderRadius: 'var(--radius-sm)' }}
            title="Personalized Recommendations & Watch History Stream"
          >
            <Sparkles size={19} />
            <span>Discover</span>
          </button>

          {isAuthenticated && (
            <>
              <button
                aria-label="Explore" onClick={() => handleNavigate('/explore')}
                className={`btn btn-sm ${currentTab === 'explore' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ borderRadius: 'var(--radius-sm)' }}
                title="Full Catalog with Filters, Search & Sorting"
              >
                <Compass size={16} />
                <span>Explore</span>
              </button>

              <button
                aria-label="Playlists" onClick={() => handleNavigate('/playlists')}
                className={`btn btn-sm ${currentTab === 'playlists' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ borderRadius: 'var(--radius-sm)' }}
              >
                <ListPlus size={16} />
                <span>Playlists</span>
              </button>

              <button
                aria-label="Clubs" onClick={() => handleNavigate('/clubs')}
                className={`btn btn-sm ${currentTab === 'clubs' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ borderRadius: 'var(--radius-sm)' }}
              >
                <Users size={16} />
                <span>Clubs</span>
              </button>

              <button
                aria-label="Watchlist" onClick={() => handleNavigate('/profile')}
                className={`btn btn-sm ${currentTab === 'profile' ? 'btn-primary' : 'btn-ghost'}`}
                style={{ borderRadius: 'var(--radius-sm)' }}
              >
                <BookmarkCheck size={16} />
                <span>Watchlist</span>
              </button>
            </>
          )}

          {canAddMovies && (
            <button
              onClick={() => { setNavOpen(false); onOpenAddMovie(); }}
              className="btn btn-sm btn-secondary"
              style={{
                borderRadius: 'var(--radius-sm)',
                borderColor: 'var(--primary-glow)',
                color: 'var(--primary)'
              }}
              title="Add new movie via TMDb Autofill (Admin Only)"
            >
              <PlusCircle size={16} />
              <span style={{ display: 'inline' }}>Add Movie</span>
            </button>
          )}
        </nav>

        {/* Right Controls: Theme + User / Demo Switcher */}
        <div className="navbar-controls">
          <button type="button" className="btn btn-secondary navbar-toggle" aria-label="Navigation menu"
            aria-expanded={navOpen} aria-controls="primary-navigation"
            onClick={() => { setNavOpen(!navOpen); setShowUserMenu(false); }}>
            <Menu size={18} />
          </button>
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="btn btn-secondary"
            style={{
              width: '38px',
              height: '38px',
              padding: 0,
              borderRadius: 'var(--radius-sm)'
            }}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun size={17} color="currentColor" /> : <Moon size={17} />}
          </button>

          {/* User Profile / Switcher Dropdown */}
          <div style={{ position: 'relative' }}>
            {isAuthenticated ? (
              <div>
                <button
                  className="account-toggle"
                  aria-label={`Account menu for ${currentUser.username}`}
                  aria-expanded={showUserMenu}
                  onClick={() => { setShowUserMenu(!showUserMenu); setNavOpen(false); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '4px 10px 4px 5px',
                    background: 'var(--bg-surface-elevated)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer'
                  }}
                >
                  <img
                    src={currentUser.avatar}
                    alt={currentUser.username}
                    style={{
                      width: '26px',
                      height: '26px',
                      borderRadius: 'var(--radius-sm)',
                      objectFit: 'cover'
                    }}
                  />
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, maxWidth: '80px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {currentUser.username}
                  </span>
                  {canAddMovies ? (
                    <span
                      style={{
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        padding: '1px 6px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'rgba(158, 87, 255, 0.15)',
                        color: 'var(--primary)',
                        border: '1px solid var(--border-focus)'
                      }}
                    >
                      ADMIN
                    </span>
                  ) : null}
                  <ChevronDown size={13} color="var(--text-muted)" />
                </button>

                {/* Dropdown Menu */}
                {showUserMenu && (
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 10px)',
                      width: '270px',
                      background: 'var(--bg-surface-elevated)',
                      border: '1px solid var(--border-glass)',
                      borderRadius: 'var(--radius-md)',
                      boxShadow: 'var(--shadow-lg)',
                      padding: '12px',
                      zIndex: 1000
                    }}
                  >
                    <div style={{ padding: '6px 10px', borderBottom: '1px solid var(--border-subtle)', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Signed in as</div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{currentUser.username}</div>
                      </div>
                      <span
                        className="badge"
                        style={{
                          background: canAddMovies ? 'rgba(158, 87, 255, 0.15)' : 'var(--bg-surface)',
                          color: canAddMovies ? 'var(--primary)' : 'var(--text-muted)',
                          border: `1px solid ${canAddMovies ? 'var(--border-focus)' : 'var(--border-subtle)'}`,
                          fontSize: '0.7rem',
                          fontWeight: 700
                        }}
                      >
                        {canAddMovies ? 'Admin' : 'Member'}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        handleNavigate('/profile');
                        setShowUserMenu(false);
                      }}
                      className="btn btn-ghost"
                      style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 10px', borderRadius: 'var(--radius-sm)' }}
                    >
                      <User size={16} />
                      <span>My Profile & History</span>
                    </button>

                    <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '8px 0' }} />

                    <button
                      onClick={async () => {
                        const result = await logout();
                        if (!result.success) showToast(result.message, "error");
                        setShowUserMenu(false);
                      }}
                      className="btn btn-danger"
                      style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 10px', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}
                    >
                      <LogOut size={16} />
                      <span>Log Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => handleNavigate('/login')}
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: 'var(--radius-sm)' }}
                >
                  Sign In
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
