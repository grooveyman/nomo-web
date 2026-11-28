import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, PhoneCall, Radio } from 'lucide-react';
import { Api } from '@/api/endpoints';
import type { Alert } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { LevelBadge } from '@/components/badges';
import { ChainChips } from '@/components/ChainChips';
import { MaskedNumber } from '@/components/MaskedNumber';
import { PageHeader } from '@/components/PageHeader';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TimeAgo } from '@/components/TimeAgo';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { LEVEL_COLORS } from '@/lib/labels';
import { cn } from '@/lib/utils';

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
    <div className="grid gap-8">
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            Live alerts
            <span className="relative flex size-2.5">
              <span className="live-ping absolute inline-flex size-full rounded-full bg-danger opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-danger" />
            </span>
          </span>
        }
        description={
          <>
            {user?.role === 'PARTNER' && user.provider ? `${user.provider} customers only · ` : ''}
            <span className="tabular">{total}</span> total · checks every 3 seconds
            {lastPoll && <span className="tabular"> · updated {lastPoll.toLocaleTimeString()}</span>}
          </>
        }
      />

      {error != null && alerts !== null && <ErrorState error={error} />}
      {alerts === null ? (
        error ? <ErrorState error={error} onRetry={load} /> : <Loading rows={4} />
      ) : alerts.length === 0 ? (
        <Card className="shadow-xs">
          <Empty title="No alerts yet" icon={<Radio />}>
            High-risk events from phones appear here within seconds.
          </Empty>
        </Card>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {alerts.map((a) => (
            <li key={a.alert_id}>
              <Card
                className={cn('relative gap-4 overflow-hidden px-5 py-4 shadow-xs', fresh.has(a.alert_id) && 'alert-new')}
              >
                <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: LEVEL_COLORS[a.level] }} aria-hidden />
                <div className="flex flex-wrap items-center gap-2">
                  <LevelBadge level={a.level} />
                  <span className="text-sm text-muted-foreground">
                    Score <span className="font-semibold text-foreground tabular">{a.score}</span>
                  </span>
                  <Badge variant="outline">{a.provider}</Badge>
                  {a.involved_auth && (
                    <Badge variant="destructive">
                      <KeyRound /> Code involved
                    </Badge>
                  )}
                  {a.call_in_progress && (
                    <Badge variant="secondary">
                      <PhoneCall /> On a call
                    </Badge>
                  )}
                  <TimeAgo iso={a.occurred_at} className="ml-auto text-sm" />
                </div>
                <dl className="grid grid-cols-2 gap-4">
                  <div className="grid gap-1">
                    <dt className="text-xs text-muted-foreground">Scam number</dt>
                    <dd>
                      {a.scam_number ? (
                        <Link
                          className="font-mono text-lg font-medium underline-offset-4 hover:underline"
                          to={`/numbers/${encodeURIComponent(a.scam_number)}`}
                        >
                          {a.scam_number}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">Hidden</span>
                      )}
                    </dd>
                  </div>
                  <div className="grid gap-1">
                    <dt className="text-xs text-muted-foreground">Customer wallet</dt>
                    <dd className="text-lg text-muted-foreground">
                      <MaskedNumber number={a.user_wallet_number} canReveal={canReveal} />
                    </dd>
                  </div>
                </dl>
                <ChainChips items={a.items} signature={a.signature} size="sm" />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
