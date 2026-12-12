import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/useAuth';

let loading;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!loading) loading = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = resolve;
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error('Google sign-in could not load. Refresh to retry.'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export function GoogleButton({ onSuccess, link = false }) {
  const { googleClientId, googleAuth } = useAuth();
  const container = useRef(null);
  const callback = useRef(null);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    callback.current = async ({ credential }) => {
      if (pending) return;
      setPending(true);
      setError('');
      const result = await googleAuth(link ? { credential, link, password } : { credential });
      setPending(false);
      if (result.success) onSuccess?.();
      else setError(result.message);
    };
  }, [googleAuth, link, password, pending, onSuccess]);
  useEffect(() => {
    if (!googleClientId) return;
    let active = true;
    loadGoogle().then(() => {
      if (!active) return;
      const google = window.google.accounts.id;
      google.initialize({ client_id: googleClientId, callback: data => active && callback.current(data) });
      google.renderButton(container.current, { theme: 'outline', size: 'large', text: 'continue_with' });
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [googleClientId]);
  if (!googleClientId) return null;
  return <div style={{ marginBlock: '1rem' }}>
    {link && <label>Confirm your WatchWise password to link Google
      <input type="password" autoComplete="current-password" className="input-modern"
        value={password} onChange={event => setPassword(event.target.value)} />
    </label>}
    <div ref={container} hidden={pending || (link && !password)} />
    {pending && <p role="status">Verifying Google account…</p>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
