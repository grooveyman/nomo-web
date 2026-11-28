import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';

export function StatTile({
  label,
  value,
  hint,
  to,
  accent,
}: {
  label: string;
  value: number | string | undefined;
  hint?: ReactNode;
  to?: string;
  accent?: 'red' | 'amber' | 'blue' | 'green' | 'purple';
}) {
  const body = (
    <>
      <span className="tile-label">{label}</span>
      <span className="tile-value">{value ?? '–'}</span>
      {hint && <span className="tile-hint">{hint}</span>}
    </>
  );
  const cls = clsx('tile', accent && `tile-${accent}`, to && 'tile-link');
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
