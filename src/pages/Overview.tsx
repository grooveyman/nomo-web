import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts';
import { BellRing, FileWarning, PhoneOff, ShieldAlert, TriangleAlert } from 'lucide-react';
import { Api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import { ChainChips } from '@/components/ChainChips';
import { PageHeader } from '@/components/PageHeader';
import { StatTile } from '@/components/StatTile';
import { Empty, ErrorState, Loading } from '@/components/States';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { shortDate } from '@/lib/format';

const SERIES = [
  { key: 'reports', name: 'Reports', color: 'var(--chart-1)' },
  { key: 'calls_ended', name: 'Calls ended', color: 'var(--chart-2)' },
  { key: 'warnings', name: 'Warnings', color: 'var(--chart-3)' },
] as const;

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="grid min-w-40 gap-1.5 rounded-lg border bg-popover px-3 py-2 text-sm shadow-md">
      <div className="font-medium">{shortDate(String(label))}</div>
      {payload.map((p) => (
        <div key={p.dataKey as string} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-muted-foreground">
            <span className="size-2 rounded-[2px]" style={{ backgroundColor: p.color }} />
            {p.name}
          </span>
          <span className="font-medium tabular">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export default function Overview() {
  const { hasRole } = useAuth();
  const { data: s, error, isPending, refetch } = useQuery({
    queryKey: ['stats'],
    queryFn: Api.stats,
    refetchInterval: 10_000,
  });

  if (isPending)
    return (
      <div className="grid gap-8">
        <PageHeader title="Overview" description="Today across all phones running Nomo" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
        <Loading rows={3} />
      </div>
    );
  if (error && !s) return <ErrorState error={error} onRetry={refetch} />;
  const stats = s!;
  const waiting = stats.pending_corrections + stats.open_candidates + stats.open_appeals;
  const totals = SERIES.map((x) => ({ ...x, total: stats.daily.reduce((n, d) => n + d[x.key], 0) }));
  const maxResponses = Math.max(1, ...stats.top_signatures.map((t) => t.responses));

  return (
    <div className="grid gap-8">
      <PageHeader title="Overview" description="Today across all phones running Nomo · refreshes every 10 seconds" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatTile label="Calls stopped today" value={stats.calls_ended_today} icon={<PhoneOff />} caption="Scam calls ended on the phone" />
        <StatTile label="Warnings today" value={stats.warnings_today} icon={<TriangleAlert />} caption="Voice and full-screen warnings shown" />
        <StatTile label="Alerts today" value={stats.alerts_today} icon={<BellRing />} caption="High-risk events sent to partners" />
        <StatTile label="Confirmed numbers" value={stats.confirmed_numbers} icon={<ShieldAlert />} caption="Blocked on every phone" />
        <StatTile label="Reports today" value={stats.reports_today} icon={<FileWarning />} caption="Numbers reported by users" />
        <StatTile
          label="Waiting for review"
          value={waiting}
          to={hasRole('ADMIN', 'REVIEWER') ? '/review' : undefined}
          caption={`${stats.pending_corrections} corrections · ${stats.open_candidates} candidates · ${stats.open_appeals} appeals`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-5">
        <Card className="shadow-xs xl:col-span-3">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Activity</CardTitle>
            <CardDescription>Last 14 days</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap gap-x-8 gap-y-2">
              {totals.map((t) => (
                <div key={t.key} className="grid gap-0.5">
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: t.color }} />
                    {t.name}
                  </span>
                  <span className="text-2xl font-semibold tracking-tight tabular">{t.total}</span>
                </div>
              ))}
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.daily} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    {SERIES.map((x) => (
                      <linearGradient key={x.key} id={`fill-${x.key}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={x.color} stopOpacity={0.22} />
                        <stop offset="95%" stopColor={x.color} stopOpacity={0.02} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="date"
                    tickFormatter={shortDate}
                    tickLine={false}
                    axisLine={false}
                    tickMargin={10}
                    minTickGap={24}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }}
                  />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 12 }} />
                  <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border)' }} />
                  {SERIES.map((x) => (
                    <Area
                      key={x.key}
                      type="monotone"
                      dataKey={x.key}
                      name={x.name}
                      stroke={x.color}
                      strokeWidth={2}
                      fill={`url(#fill-${x.key})`}
                      isAnimationActive={false}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-xs xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Top signatures</CardTitle>
            <CardDescription>Most frequent scam patterns phones responded to</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.top_signatures.length === 0 ? (
              <Empty title="No responses yet" />
            ) : (
              <ol className="grid gap-5">
                {stats.top_signatures.map((t, i) => (
                  <li key={t.signature} className="grid gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex items-start gap-3">
                        <span className="mt-1 w-4 text-sm text-muted-foreground tabular">{i + 1}</span>
                        <ChainChips signature={t.signature} size="sm" />
                      </span>
                      <span className="text-sm font-semibold tabular">{t.responses}</span>
                    </div>
                    <div className="ml-7 h-1 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-foreground/70" style={{ width: `${(t.responses / maxResponses) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
