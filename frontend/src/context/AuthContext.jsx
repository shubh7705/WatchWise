import React, { useEffect, useState } from 'react';
import { request } from '../services/api';

import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [googleClientId, setGoogleClientId] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    for (const key of ['watchwise_current_user', 'watchwise_users', 'watchwise_watch_history',
      'watchwise_reviews_v2', 'watchwise_clubs', 'watchwise_playlists', 'watchwise_movies_v2']) {
      localStorage.removeItem(key);
    }
    let active = true;
    request('/auth/session/').then(({ user, google_client_id }) => {
      if (active) { setCurrentUser(user); setGoogleClientId(google_client_id); setReady(true); }
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [attempt]);

  async function changeAccount(path, data) {
    try {
      const { user } = await request('/auth/' + path + '/', 'POST', data);
      setCurrentUser(user);
      return { success: true, user };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }
  if (!ready) return error
    ? <div role="alert">{error} <button onClick={() => { setError(''); setAttempt(a => a + 1); }}>Retry</button></div>
    : <p role="status">Loading WatchWise…</p>;
  return <AuthContext.Provider value={{
    currentUser, isAdmin: !!currentUser?.is_staff, isAuthenticated: !!currentUser,
    canAddMovies: !!currentUser?.can_add_movies, googleClientId,
    googleAuth: data => changeAccount('google', data),
    login: (username, password) => changeAccount('login', { username, password }),
    signup: data => changeAccount('signup', data),
    logout: () => changeAccount('logout', {}),
    updateProfile: data => changeAccount('profile', data),
  }}>{children}</AuthContext.Provider>;
}
