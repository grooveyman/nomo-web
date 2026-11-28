import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Loader2, Search } from 'lucide-react';
import { Api } from '@/api/endpoints';
import { useAuth } from '@/auth/AuthContext';
import type { NumberStatus } from '@/api/types';
import { StatusBadge } from '@/components/badges';
import { NetworkBadge } from '@/components/NetworkBadge';
import { NetworkSelect } from '@/components/NetworkSelect';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TimeAgo } from '@/components/TimeAgo';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NETWORK_LABELS, NUMBER_STATUSES, STATUS_LABELS, isNetwork } from '@/lib/labels';
import { ago } from '@/lib/format';

const PAGE_SIZE = 50;

export default function Numbers() {
  const { user } = useAuth();
  const partnerNetwork = user?.role === 'PARTNER' && isNetwork(user?.provider) ? user.provider : undefined;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') as NumberStatus | null) ?? undefined;
  const networkParam = params.get('network');
  const network = isNetwork(networkParam) ? networkParam : undefined;
  const q = params.get('q') ?? '';
  const page = Number(params.get('page') ?? '1') || 1;
  const [search, setSearch] = useState(q);

  const update = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  // debounce search 300 ms
  useEffect(() => {
    if (search === q) return;
    const t = setTimeout(() => update({ q: search.trim() || undefined, page: undefined }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const { data, error, isPending, refetch, isFetching } = useQuery({
    queryKey: ['numbers', { status, network, q, page }],
    queryFn: () => Api.numbers({ status, network, q: q || undefined, page }),
    placeholderData: keepPreviousData,
    refetchInterval: 5000,
  });

  const open = (n: string) => navigate(`/numbers/${encodeURIComponent(n)}`);

  return (
    <div className="grid gap-6">
      <PageHeader title="Numbers" description="Phone numbers reported by Nomo users, and their current status" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={status ?? 'ALL'} onValueChange={(v) => update({ status: v === 'ALL' ? undefined : v, page: undefined })}>
            <TabsList>
              <TabsTrigger value="ALL">All</TabsTrigger>
              {NUMBER_STATUSES.map((s) => (
                <TabsTrigger key={s} value={s}>
                  {STATUS_LABELS[s]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {partnerNetwork ? (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <NetworkBadge network={partnerNetwork} /> {NETWORK_LABELS[partnerNetwork]} numbers only
            </span>
          ) : (
            <NetworkSelect value={network} onChange={(v) => update({ network: v, page: undefined })} />
          )}
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            className="pl-8"
            placeholder="Search 0241, 233241, +233 24…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search numbers"
          />
          {isFetching && <Loader2 className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
        </div>
      </div>

      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Card className="gap-0 py-0 shadow-xs">
          {!data || data.items.length === 0 ? (
            <Empty title="No numbers found">Try a different search, status or network filter.</Empty>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Number</TableHead>
                    <TableHead>Network</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Distinct reporters</TableHead>
                    <TableHead className="text-right">Unblocks</TableHead>
                    <TableHead>First reported</TableHead>
                    <TableHead className="pr-4">Last reported</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((n) => (
                    <TableRow
                      key={n.number}
                      tabIndex={0}
                      className="cursor-pointer"
                      onClick={() => open(n.number)}
                      onKeyDown={(e) => e.key === 'Enter' && open(n.number)}
                    >
                      <TableCell className="pl-4 font-mono font-medium">{n.number}</TableCell>
                      <TableCell>
                        <NetworkBadge network={n.network} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={n.status} />
                      </TableCell>
                      <TableCell className="text-right tabular">{n.distinct_reporters}</TableCell>
                      <TableCell className="text-right tabular">{n.unblock_count}</TableCell>
                      <TableCell>
                        <TimeAgo iso={n.first_reported_at} />
                      </TableCell>
                      <TableCell className="pr-4 text-muted-foreground" title={n.last_reported_at ?? ''}>
                        {n.last_reported_at ? ago(n.last_reported_at) : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={(p) => update({ page: String(p) })} />
            </>
          )}
        </Card>
      )}
    </div>
  );
}
