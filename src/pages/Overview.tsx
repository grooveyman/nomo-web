import { useQuery } from '@tanstack/react-query';
import {
  CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Api } from '../api/endpoints';
import { useAuth } from '../auth/AuthContext';
import { ChainChips } from '../components/ChainChips';
import { StatTile } from '../components/StatTile';
import { ErrorState, Loading, Empty } from '../components/States';
import { shortDate } from '../lib/format';

const SERIES = [
  { key: 'reports', name: 'Reports', color: 'var(--series-1)' },
  { key: 'calls_ended', name: 'Calls ended', color: 'var(--series-2)' },
  { key: 'warnings', name: 'Warnings', color: 'var(--series-3)' },
] as const;

export default function Overview() {
  const { hasRole } = useAuth();
  const { data, error, isPending, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['stats'],
    queryFn: Api.stats,
    refetchInterval: 10_000,
  });

  if (isPending) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={refetch} />;
  const s = data!;
  const waiting = s.pending_corrections + s.open_candidates + s.open_appeals;
  const canReview = hasRole('ADMIN', 'REVIEWER');

  return (
    <div className="page">
      <div className="page-head">
        <h1>Overview</h1>
        <span className="muted small">
          Refreshes every 10 s · updated {new Date(dataUpdatedAt).toLocaleTimeString()}
        </span>
      </div>

      <div className="tiles">
        <StatTile label="Calls stopped today" value={s.calls_ended_today} accent="red" />
        <StatTile label="Warnings today" value={s.warnings_today} accent="amber" />
        <StatTile label="Alerts today" value={s.alerts_today} accent="purple" />
        <StatTile label="Confirmed numbers" value={s.confirmed_numbers} accent="red" />
        <StatTile label="Reports today" value={s.reports_today} accent="blue" />
        <StatTile
          label="Waiting for review"
          value={waiting}
          accent="green"
          to={canReview ? '/review' : undefined}
          hint={`${s.pending_corrections} corrections · ${s.open_candidates} candidates · ${s.open_appeals} appeals`}
        />
      </div>

      <div className="grid-2">
        <section className="card">
          <h2>Last 14 days</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={s.daily} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid stroke="var(--grid)" vertical={false} />
                <XAxis dataKey="date" tickFormatter={shortDate} stroke="var(--muted)" tick={{ fontSize: 14 }} />
                <YAxis allowDecimals={false} stroke="var(--muted)" tick={{ fontSize: 14 }} />
                <Tooltip
                  labelFormatter={(d) => shortDate(String(d))}
                  contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)' }}
                />
                <Legend wrapperStyle={{ fontSize: 15 }} />
                {SERIES.map((x) => (
                  <Line
                    key={x.key}
                    type="monotone"
                    dataKey={x.key}
                    name={x.name}
                    stroke={x.color}
                    strokeWidth={3}
                    dot={{ r: 3 }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <h2>Top signatures</h2>
          {s.top_signatures.length === 0 ? (
            <Empty>No responses yet.</Empty>
          ) : (
            <ol className="sig-list">
              {s.top_signatures.map((t) => (
                <li key={t.signature}>
                  <ChainChips signature={t.signature} />
                  <span className="count-badge" title="Responses">
                    {t.responses}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
