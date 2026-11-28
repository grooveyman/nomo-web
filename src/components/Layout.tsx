import { NavLink, Outlet } from 'react-router-dom';
import clsx from 'clsx';
import type { Role } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { useTheme } from '../lib/theme';
import { useSyncVersion } from './HealthBanner';

interface NavItem { to: string; label: string; roles?: Role[] }

const NAV: NavItem[] = [
  { to: '/', label: 'Overview' },
  { to: '/alerts', label: 'Live alerts' },
  { to: '/numbers', label: 'Numbers' },
  { to: '/review', label: 'Review', roles: ['ADMIN', 'REVIEWER'] },
  { to: '/sequences', label: 'Sequences', roles: ['ADMIN', 'REVIEWER'] },
  { to: '/tactics', label: 'Tactics' },
  { to: '/exports', label: 'Exports' },
  { to: '/audit', label: 'Audit', roles: ['ADMIN'] },
  { to: '/demo', label: 'Demo', roles: ['ADMIN'] },
];

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden>
        <path d="M16 2 4 7v8c0 7.5 5.1 13.4 12 15 6.9-1.6 12-7.5 12-15V7L16 2z" fill="currentColor" />
        <path d="m11 16 4 4 7-8" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="logo-text">
        Nomo <span className="logo-sub">MoMo Fraud Shield</span>
      </span>
    </span>
  );
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <button
      type="button"
      className="icon-button"
      onClick={toggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const syncVersion = useSyncVersion();
  const nav = NAV.filter((n) => !n.roles || (user && n.roles.includes(user.role)));

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-row">
          <Logo />
          <div className="topbar-right">
            {syncVersion !== undefined && (
              <span className="pill muted" title="Rules version phones sync to">
                sync v{syncVersion}
              </span>
            )}
            {user && (
              <span className="user">
                <span className="user-name">{user.name}</span>
                <span className="pill pill-role">
                  {user.role}
                  {user.provider ? ` · ${user.provider}` : ''}
                </span>
              </span>
            )}
            <ThemeToggle />
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
        <nav className="nav" aria-label="Main">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => clsx('nav-link', isActive && 'active')}>
              {n.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
