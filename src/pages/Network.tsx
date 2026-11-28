import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Network as NetworkIcon } from 'lucide-react';
import { Api } from '@/api/endpoints';
import type { NetworkAction } from '@/api/types';
import { DotBadge } from '@/components/badges';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TimeAgo } from '@/components/TimeAgo';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const PAGE_SIZE = 50;

const ACTION_COLORS: Record<NetworkAction, string> = {
  allow: '#16A34A',
  warn: '#D97706',
  delay: '#2563EB',
  reject: '#DC2626',
};

const NETWORK_LABELS: Record<string, string> = { mtn: 'MTN', telecel: 'Telecel', at: 'AirtelTigo' };

export default function Network() {
  const [page, setPage] = useState(1);
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['network-decisions', page],
    queryFn: () => Api.networkDecisions(page),
    placeholderData: keepPreviousData,
    refetchInterval: 5000,
  });

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Network plug-in"
        description="Answers the plug-in gave to MTN, Telecel and AirtelTigo, with the score and every reason · newest first"
      />
      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Card className="gap-0 py-0 shadow-xs">
          {!data?.items.length ? (
            <Empty title="No decisions yet" icon={<NetworkIcon />}>
              Each time a network asks the plug-in about a payment, call or SMS, the decision appears here.
            </Empty>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Time</TableHead>
                    <TableHead>Network</TableHead>
                    <TableHead>Hook</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead className="text-right">Score</TableHead>
                    <TableHead>Reasons</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="pr-4">Outcome</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="pl-4 align-top">
                        <TimeAgo iso={d.created_at} stacked />
                      </TableCell>
                      <TableCell className="align-top">
                        {d.network ? <Badge variant="outline">{NETWORK_LABELS[d.network] ?? d.network}</Badge> : '—'}
                      </TableCell>
                      <TableCell className="align-top font-mono text-xs">{d.hook}</TableCell>
                      <TableCell className="align-top">
                        <DotBadge color={ACTION_COLORS[d.action] ?? '#6B7280'}>{d.action.toUpperCase()}</DotBadge>
                      </TableCell>
                      <TableCell className="text-right align-top text-base font-semibold tabular">{d.score}</TableCell>
                      <TableCell className="max-w-md align-top whitespace-normal">
                        {d.reasons.length ? (
                          <ul className="grid gap-1 text-sm">
                            {d.reasons.map((r, i) => (
                              <li key={i}>{r}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right align-top tabular">
                        {d.amount != null ? `GH₵ ${d.amount.toLocaleString()}` : '—'}
                      </TableCell>
                      <TableCell className="pr-4 align-top text-sm text-muted-foreground">{d.outcome ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
            </>
          )}
        </Card>
      )}
    </div>
  );
}
