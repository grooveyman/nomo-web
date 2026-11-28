import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Logo, ThemeToggle } from '../components/Layout';
import { errorMessage } from '../components/Toasts';

const DEMO_ACCOUNTS = [
  { email: 'admin@demo.momoshield', password: 'Admin123!', role: 'ADMIN' },
  { email: 'reviewer@demo.momoshield', password: 'Review123!', role: 'REVIEWER' },
  { email: 'mtn@demo.momoshield', password: 'Partner123!', role: 'PARTNER · MTN' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? err.message || 'Wrong e-mail or password' : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-corner">
        <ThemeToggle />
      </div>
      <div className="auth-card">
        <Logo />
        <h1>Sign in</h1>
        <p className="muted">Oversight dashboard for trusted reviewers and partners.</p>
        <form onSubmit={submit} className="form">
          <label className="field">
            <span>E-mail</span>
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <div className="inline-error" role="alert">
              {error}
            </div>
          )}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="demo-hint">
          <div className="demo-hint-title">Demo accounts</div>
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              className="demo-account"
              onClick={() => {
                setEmail(a.email);
                setPassword(a.password);
                setError(null);
              }}
            >
              <span className="mono">{a.email}</span>
              <span className="mono muted">{a.password}</span>
              <span className="pill pill-role">{a.role}</span>
            </button>
          ))}
        </div>
        <p className="muted small">
          Think your number was wrongly listed? <Link to="/appeal">Ask for a review</Link>
        </p>
      </div>
    </div>
  );
}
