import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { MovieProvider } from './context/MovieContext';
import { Navbar } from './components/Navbar';
import { Toast } from './components/Toast';
import { AddMovieModal } from './components/AddMovieModal';
import { CreateClubModal } from './components/CreateClubModal';
import { TrailerModal } from './components/TrailerModal';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';

import { HomePage } from './pages/HomePage';
import { MoviesPage } from './pages/MoviesPage';
import { MovieDetailPage } from './pages/MovieDetailPage';
import { ClubsPage } from './pages/ClubsPage';
import { ClubDetailPage } from './pages/ClubDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { PlaylistsPage } from './pages/PlaylistsPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  return children;
};

function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAddMovieModalOpen, setIsAddMovieModalOpen] = useState(false);
  const [isCreateClubModalOpen, setIsCreateClubModalOpen] = useState(false);


  const handleSelectMovie = (movieId) => {
    navigate(`/movies/${movieId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectClub = (clubId) => {
    navigate(`/clubs/${clubId}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Glass Navbar with separate Home and Explore tabs */}
      <Navbar onOpenAddMovie={() => setIsAddMovieModalOpen(true)} />

      {/* Main View Router */}
      <main style={{ flex: 1 }}>
        <Routes>
          {/* Frontpage: Personalized recommendations & watch stream (Public) */}
          <Route
            path="/"
            element={<HomePage onSelectMovie={handleSelectMovie} />}
          />

          {/* Movie Details (Public) */}
          <Route
            path="/movies/:id"
            element={
              <MovieDetailPage
                onBack={() => navigate('/')}
                onSelectMovie={handleSelectMovie}
              />
            }
          />

          {/* Explore: Full searchable & filterable movie catalog (Protected) */}
          <Route
            path="/explore"
            element={
              <ProtectedRoute>
                <MoviesPage
                  onSelectMovie={handleSelectMovie}
                  onOpenAddMovie={() => setIsAddMovieModalOpen(true)}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/movies"
            element={
              <ProtectedRoute>
                <MoviesPage
                  onSelectMovie={handleSelectMovie}
                  onOpenAddMovie={() => setIsAddMovieModalOpen(true)}
                />
              </ProtectedRoute>
            }
          />

          {/* Playlists (Protected) */}
          <Route
            path="/playlists"
            element={
              <ProtectedRoute>
                <PlaylistsPage onSelectMovie={handleSelectMovie} />
              </ProtectedRoute>
            }
          />

          {/* Clubs (Protected) */}
          <Route
            path="/clubs"
            element={
              <ProtectedRoute>
                <ClubsPage
                  onSelectClub={handleSelectClub}
                  onOpenCreateClub={() => setIsCreateClubModalOpen(true)}
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/clubs/:id"
            element={
              <ProtectedRoute>
                <ClubDetailPage onBack={() => navigate('/clubs')} />
              </ProtectedRoute>
            }
          />

          {/* Profile & Watchlist (Protected) */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage
                  onSelectMovie={handleSelectMovie}
                  onSelectClub={handleSelectClub}
                />
              </ProtectedRoute>
            }
          />

          {/* Auth */}
          <Route
            path="/login"
            element={
              <LoginPage
                onNavigateToSignup={() => navigate('/signup', { state: location.state })}
                onSuccess={() => navigate(location.state?.from || '/', { replace: true })}
              />
            }
          />
          <Route
            path="/signup"
            element={
              <SignupPage
                onNavigateToLogin={() => navigate('/login', { state: location.state })}
                onSuccess={() => navigate(location.state?.from || '/', { replace: true })}
              />
            }
          />

          {/* Catch-all redirect to Home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Global Modals */}
      <AddMovieModal
        isOpen={isAddMovieModalOpen}
        onClose={() => setIsAddMovieModalOpen(false)}
        onMovieAdded={(newId) => handleSelectMovie(newId)}
      />

      <CreateClubModal
        isOpen={isCreateClubModalOpen}
        onClose={() => setIsCreateClubModalOpen(false)}
        onClubCreated={(newId) => handleSelectClub(newId)}
      />

      <TrailerModal />

      <AddToPlaylistModal />

      {/* Floating Toast notification */}
      <Toast />

      <footer className="site-footer"><div className="app-container"><strong>WatchWise</strong><span>Movie data from TMDb</span></div></footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <MovieProvider>
          <MainLayout />
        </MovieProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
