import { useQuery } from '@tanstack/react-query';
import { Api } from '@/api/endpoints';
import { ChainChips } from '@/components/ChainChips';
import { PageHeader } from '@/components/PageHeader';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TimeAgo } from '@/components/TimeAgo';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { adjClass, signed } from '@/lib/labels';
import { cn } from '@/lib/utils';

const ADJ: Record<string, string> = {
  'adj-pos': 'bg-danger/10 text-danger',
  'adj-neg': 'bg-success/10 text-success',
  'adj-zero': 'bg-muted text-muted-foreground',
};

export default function Sequences() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['sequences'],
    queryFn: Api.sequences,
    refetchInterval: 10_000,
  });

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Sequences"
        description="Scam patterns phones have seen, and the shared score adjustment applied on every phone"
      />
      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Card className="gap-0 py-0 shadow-xs">
          {!data?.items.length ? (
            <Empty title="No sequences yet" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Signature</TableHead>
                  <TableHead className="text-right">Adjustment</TableHead>
                  <TableHead className="text-right">Responses</TableHead>
                  <TableHead className="text-right">Real scams</TableHead>
                  <TableHead className="text-right">False alarms</TableHead>
                  <TableHead className="text-right">Missed scams</TableHead>
                  <TableHead className="pr-4">Last seen</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...data.items]
                  .sort((a, b) => b.responses - a.responses)
                  .map((s) => (
                    <TableRow key={s.signature}>
                      <TableCell className="pl-4">
                        <ChainChips signature={s.signature} size="sm" />
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={cn('inline-flex min-w-11 justify-center rounded-md px-2 py-0.5 font-semibold tabular', ADJ[adjClass(s.shared_adjustment)])}>
                          {signed(s.shared_adjustment)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-medium tabular">{s.responses}</TableCell>
                      <TableCell className="text-right tabular">{s.real_scams}</TableCell>
                      <TableCell className="text-right tabular">{s.false_alarms}</TableCell>
                      <TableCell className="text-right tabular">{s.missed_scams}</TableCell>
                      <TableCell className="pr-4">
                        <TimeAgo iso={s.last_seen_at} stacked />
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}
    </div>
  );
}
