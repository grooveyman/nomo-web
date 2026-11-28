import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, CircleCheck, Eye, ShieldX } from 'lucide-react';
import { ApiError } from '@/api/client';
import { Api } from '@/api/endpoints';
import type { NumberStatus } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { LevelBadge, StateBadge, StatusBadge } from '@/components/badges';
import { NetworkBadge } from '@/components/NetworkBadge';
import { ChainChips } from '@/components/ChainChips';
import { ReasonDialog } from '@/components/ReasonDialog';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TimeAgo } from '@/components/TimeAgo';
import { useToast } from '@/components/Toasts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { STATUS_LABELS, humanize } from '@/lib/labels';

const ACTIONS: { status: NumberStatus; label: string; icon: ReactNode; variant: 'destructive' | 'outline' }[] = [
  { status: 'CONFIRMED', label: 'Confirm as scam', icon: <ShieldX />, variant: 'destructive' },
  { status: 'UNDER_REVIEW', label: 'Put under review', icon: <Eye />, variant: 'outline' },
  { status: 'CLEARED', label: 'Clear', icon: <CircleCheck />, variant: 'outline' },
];

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="grid gap-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular">{value}</span>
    </div>
  );
}

export default function NumberDetail() {
  const { number = '' } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const { hasRole } = useAuth();
  const canAct = hasRole('ADMIN', 'REVIEWER');
  const [action, setAction] = useState<NumberStatus | null>(null);

  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['number', number],
    queryFn: () => Api.number(number),
    refetchInterval: 5000,
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 1,
  });

  useEffect(() => {
    if (error instanceof ApiError && error.status === 404) {
      toast.error(error);
      navigate(-1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  async function changeStatus(status: NumberStatus, reason: string) {
    try {
      await Api.setStatus(number, status, reason);
      toast.success(`${number} is now ${STATUS_LABELS[status].toLowerCase()}`);
      qc.invalidateQueries({ queryKey: ['number', number] });
      qc.invalidateQueries({ queryKey: ['numbers'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
    } catch (e) {
      toast.error(e);
      throw e;
    }
  }

  if (isPending) return <Loading rows={6} />;
  if (error && !data) return <ErrorState error={error} onRetry={refetch} />;
  const d = data!;
  const current = ACTIONS.find((a) => a.status === action);

  return (
    <div className="grid gap-6">
      <div className="grid gap-4">
        <Button variant="ghost" size="sm" asChild className="w-fit text-muted-foreground">
          <Link to="/numbers">
            <ArrowLeft /> Numbers
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-3xl font-semibold tracking-tight">{d.number}</h1>
              <NetworkBadge network={d.network} fallback={null} />
              <StatusBadge status={d.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              First reported <TimeAgo iso={d.first_reported_at} /> · last <TimeAgo iso={d.last_reported_at} />
            </p>
          </div>
          {canAct && (
            <div className="flex flex-wrap gap-2">
              {ACTIONS.filter((a) => a.status !== d.status).map((a) => (
                <Button key={a.status} variant={a.variant} onClick={() => setAction(a.status)}>
                  {a.icon}
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>

      <Card className="shadow-xs">
        <CardContent className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Stat label="Reports" value={d.report_count} />
          <Stat label="Distinct reporters" value={d.distinct_reporters} />
          <Stat label="Unblocks" value={d.unblock_count} />
          <Stat label="Appeals" value={d.appeals.length} />
        </CardContent>
      </Card>

      <Card className="gap-0 pb-0 shadow-xs">
        <CardHeader className="border-b">
          <CardTitle className="text-base font-semibold">Reports</CardTitle>
          <CardDescription>{d.reports.length} reports from phones</CardDescription>
        </CardHeader>
        {d.reports.length === 0 ? (
          <Empty title="No reports" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">Time</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Signature</TableHead>
                <TableHead className="pr-4">Device</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {d.reports.map((r, i) => (
                <TableRow key={i}>
                  <TableCell className="pl-4">
                    <TimeAgo iso={r.occurred_at} stacked />
                  </TableCell>
                  <TableCell>{humanize(r.source)}</TableCell>
                  <TableCell className="max-w-72 whitespace-normal">
                    {humanize(r.reason)}
                    {r.note && <p className="mt-1 text-sm text-muted-foreground">“{r.note}”</p>}
                  </TableCell>
                  <TableCell>
                    <LevelBadge level={r.level} />
                  </TableCell>
                  <TableCell>
                    <ChainChips signature={r.signature} size="sm" />
                  </TableCell>
                  <TableCell className="pr-4 font-mono text-muted-foreground">{r.device_id}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="gap-0 pb-0 shadow-xs">
          <CardHeader className="border-b">
            <CardTitle className="text-base font-semibold">Unblocks</CardTitle>
            <CardDescription>Phones where a user unblocked this number</CardDescription>
          </CardHeader>
          {d.unblocks.length === 0 ? (
            <Empty title="No unblocks" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Time</TableHead>
                  <TableHead>Signature</TableHead>
                  <TableHead className="pr-4">Device</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {d.unblocks.map((u, i) => (
                  <TableRow key={i}>
                    <TableCell className="pl-4">
                      <TimeAgo iso={u.occurred_at} stacked />
                    </TableCell>
                    <TableCell>
                      <ChainChips signature={u.signature} size="sm" />
                    </TableCell>
                    <TableCell className="pr-4 font-mono text-muted-foreground">{u.device_id}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Appeals</CardTitle>
            <CardDescription>Requests from the number’s owner</CardDescription>
          </CardHeader>
          <CardContent>
            {d.appeals.length === 0 ? (
              <Empty title="No appeals" />
            ) : (
              <ul className="grid gap-3">
                {d.appeals.map((a) => (
                  <li key={a.appeal_id} className="grid gap-2 rounded-lg border p-4">
                    <div className="flex items-center justify-between gap-3">
                      <StateBadge value={a.status} />
                      <TimeAgo iso={a.created_at} className="text-sm" />
                    </div>
                    <p className="leading-relaxed">{a.message}</p>
                    <p className="text-sm text-muted-foreground">Contact: {a.contact}</p>
                    {a.decided_by && (
                      <p className="text-sm text-muted-foreground">
                        Decided by {a.decided_by}
                        {a.note && <> · “{a.note}”</>}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-xs">
        <CardHeader>
          <CardTitle className="text-base font-semibold">History</CardTitle>
          <CardDescription>Status changes, newest first</CardDescription>
        </CardHeader>
        <CardContent>
          {d.history.length === 0 ? (
            <Empty title="No status changes yet" />
          ) : (
            <ol className="relative grid gap-6 border-l pl-6">
              {d.history.map((h, i) => (
                <li key={i} className="relative grid gap-1.5">
                  <span className="absolute top-1.5 -left-[29px] size-2.5 rounded-full border-2 border-background bg-foreground" aria-hidden />
                  <div className="flex flex-wrap items-center gap-2">
                    {h.from_status ? <StatusBadge status={h.from_status} /> : <span className="text-sm text-muted-foreground">New</span>}
                    <ArrowRight className="size-3.5 text-muted-foreground" />
                    <StatusBadge status={h.to_status} />
                    <span className="text-sm text-muted-foreground">by {h.by}</span>
                    <TimeAgo iso={h.at} className="ml-auto text-sm" />
                  </div>
                  {h.reason && <p className="text-sm text-muted-foreground">{h.reason}</p>}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {action && current && (
        <ReasonDialog
          title={`${current.label}?`}
          description={
            <>
              {d.number} will change from <strong>{STATUS_LABELS[d.status]}</strong> to <strong>{STATUS_LABELS[action]}</strong>. Phones
              receive the change on their next sync.
            </>
          }
          confirmLabel={current.label}
          danger={action === 'CONFIRMED'}
          onSubmit={(reason) => changeStatus(action, reason)}
          onClose={() => setAction(null)}
        />
      )}
    </div>
  );
}
