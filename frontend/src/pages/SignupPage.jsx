import { GoogleButton } from '../components/GoogleButton';
import React, { useState } from 'react';
import { Lock, User, Mail } from 'lucide-react';
import { AccountLayout } from '../components/AccountLayout';
import { useAuth } from '../context/useAuth';
import { useMovies } from '../context/useMovies';

export const SignupPage = ({ onNavigateToLogin, onSuccess }) => {
  const { signup } = useAuth();
  const { showToast } = useMovies();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');

  const [pending, setPending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (pending) return;
    setError('');
    if (!username.trim()) {
      setError('Please provide a username.');
      return;
    }

    setPending(true);
    const result = await signup({ username, email, password, bio });
    if (result.success) {
      showToast(`Welcome to WatchWise, ${username}!`);
      onSuccess();
    } else {
      setPending(false);
      setError(result.message);
    }
  };

  return (
    <AccountLayout title="Create an account">
        <GoogleButton onSuccess={onSuccess} />
        {error && (
          <div style={{ padding: '10px 14px', background: 'rgba(244, 63, 94, 0.15)', border: '1px solid rgba(244, 63, 94, 0.3)', borderRadius: 'var(--radius-sm)', color: '#fb7185', fontSize: '0.85rem', marginBottom: '18px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ marginBottom: '24px' }}>
          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="signup-username" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Username
            </label>
            <div style={{ position: 'relative' }}>
              <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="signup-username"
                type="text"
                placeholder="e.g. cinema_lover"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-modern"
                style={{ paddingLeft: '40px' }}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="signup-email" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="signup-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-modern"
                style={{ paddingLeft: '40px' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="signup-password" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
              <input
                id="signup-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-modern"
                style={{ paddingLeft: '40px' }}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: '22px' }}>
            <label htmlFor="signup-bio" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Bio (Optional)
            </label>
            <input
              id="signup-bio"
              type="text"
              placeholder="What types of cinema do you enjoy?"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="input-modern"
            />
          </div>

          <button disabled={pending} aria-busy={pending} type="submit" className="btn btn-primary" style={{ width: '100%', borderRadius: 'var(--radius-md)', padding: '12px' }}>
            {pending ? 'Creating account…' : 'Join WatchWise'}
          </button>
        </form>

        <div style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <button
            type="button"
            onClick={onNavigateToLogin}
            style={{ color: 'var(--primary)', fontWeight: 700, textDecoration: 'underline', cursor: 'pointer' }}
          >
            Sign In
          </button>
        </div>
    </AccountLayout>
  );
};
