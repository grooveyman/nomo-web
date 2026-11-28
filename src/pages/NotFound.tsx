import { Link } from 'react-router-dom';
import { Logo } from '../components/Layout';

export default function NotFound() {
  return (
    <div className="auth-page">
      <div className="auth-card">
        <Logo />
        <h1>Page not found</h1>
        <p className="muted">That page does not exist.</p>
        <div className="btn-row">
          <Link className="btn btn-primary" to="/">
            Go to dashboard
          </Link>
          <Link className="btn btn-ghost" to="/appeal">
            Appeal a listing
          </Link>
        </div>
      </div>
    </div>
  );
}
