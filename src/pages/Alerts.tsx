import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Api } from '../api/endpoints';
import type { Alert } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { ChainChips } from '../components/ChainChips';
import { LevelBadge } from '../components/LevelBadge';
import { MaskedNumber } from '../components/MaskedNumber';
import { Empty, ErrorState, Loading } from '../components/States';
import { TimeAgo } from '../components/TimeAgo';

const POLL_MS = 3000;
const FLASH_MS = 5000;

const newest = (list: Alert[]) =>
  list.reduce<string | undefined>((m, a) => (!m || a.received_at > m ? a.received_at : m), undefined);

export default function Alerts() {
  const { user, hasRole } = useAuth();
  const [alerts, setAlerts] = useState<Alert[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<unknown>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [lastPoll, setLastPoll] = useState<Date | null>(null);
  const sinceRef = useRef<string | undefined>(undefined);
  const loadedRef = useRef(false);
  const alertsRef = useRef<Alert[] | null>(null);

  const canReveal = hasRole('ADMIN', 'PARTNER');

  const load = useCallback(async () => {
    try {
      if (!loadedRef.current) {
        const res = await Api.alerts();
        const sorted = [...res.items].sort((a, b) => b.received_at.localeCompare(a.received_at));
        alertsRef.current = sorted;
        setAlerts(sorted);
        setTotal(res.total);
        sinceRef.current = newest(sorted);
        loadedRef.current = true;
      } else {
        const res = await Api.alerts(sinceRef.current);
        const have = new Set((alertsRef.current ?? []).map((a) => a.alert_id));
        const add = res.items
          .filter((a) => !have.has(a.alert_id))
          .sort((a, b) => b.received_at.localeCompare(a.received_at));
        if (add.length) {
          const ids = add.map((a) => a.alert_id);
          const next = [...add, ...(alertsRef.current ?? [])];
          alertsRef.current = next;
          setAlerts(next);
          setTotal((t) => t + add.length);
          setFresh((f) => new Set([...f, ...ids]));
          setTimeout(
            () =>
              setFresh((f) => {
                const n = new Set(f);
                ids.forEach((id) => n.delete(id));
                return n;
              }),
            FLASH_MS,
          );
        }
        if (res.items.length) {
          const n = newest(res.items);
          if (n && (!sinceRef.current || n > sinceRef.current)) sinceRef.current = n;
        }
      }
      setError(null);
      setLastPoll(new Date());
    } catch (e) {
      setError(e);
    }
  }, []);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      await load();
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [load]);

  return (
    <div className="page">
      <div className="page-head">
        <h1>
          Live alerts <span className="live-dot" aria-hidden />
        </h1>
        <span className="muted small">
          {user?.role === 'PARTNER' && user.provider ? `${user.provider} alerts only · ` : ''}
          {total} total · checks every 3 s
          {lastPoll && ` · last ${lastPoll.toLocaleTimeString()}`}
        </span>
      </div>

      {error != null && alerts !== null && <ErrorState error={error} />}
      {alerts === null ? (
        error ? <ErrorState error={error} onRetry={load} /> : <Loading />
      ) : alerts.length === 0 ? (
        <Empty>No alerts yet. New alerts from phones appear here within seconds.</Empty>
      ) : (
        <ul className="alert-list">
          {alerts.map((a) => (
            <li key={a.alert_id} className={clsx('alert-card', `alert-${a.level.toLowerCase()}`, fresh.has(a.alert_id) && 'alert-new')}>
              <div className="alert-top">
                <LevelBadge level={a.level} />
                <span className="alert-score" title="Score">
                  {a.score}
                </span>
                <span className="pill">{a.provider}</span>
                {a.involved_auth && <span className="flag flag-auth">Code involved</span>}
                {a.call_in_progress && <span className="flag flag-call">Call in progress</span>}
                <span className="spacer" />
                <TimeAgo iso={a.occurred_at} />
              </div>
              <div className="alert-numbers">
                <div>
                  <span className="label">Scam number</span>
                  {a.scam_number ? (
                    <Link className="mono strong" to={`/numbers/${encodeURIComponent(a.scam_number)}`}>
                      {a.scam_number}
                    </Link>
                  ) : (
                    <span className="muted">Hidden</span>
                  )}
                </div>
                <div>
                  <span className="label">User wallet</span>
                  <MaskedNumber number={a.user_wallet_number} canReveal={canReveal} />
                </div>
              </div>
              <ChainChips items={a.items} signature={a.signature} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
