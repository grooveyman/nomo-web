import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Api } from '@/api/endpoints';
import { PageHeader } from '@/components/PageHeader';
import { Pagination } from '@/components/Pagination';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TimeAgo } from '@/components/TimeAgo';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const PAGE_SIZE = 100;

export default function Audit() {
  const [page, setPage] = useState(1);
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['audit', page],
    queryFn: () => Api.audit(page),
    placeholderData: keepPreviousData,
    refetchInterval: 10_000,
  });

  return (
    <div className="grid gap-6">
      <PageHeader title="Audit log" description="Every sign-in, decision and export, newest first" />
      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Card className="gap-0 py-0 shadow-xs">
          {!data?.items.length ? (
            <Empty title="No entries yet" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Time</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead className="pr-4">Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((a, i) => (
                    <TableRow key={`${a.at}-${i}`}>
                      <TableCell className="pl-4">
                        <TimeAgo iso={a.at} stacked />
                      </TableCell>
                      <TableCell>{a.user_email ?? <span className="text-muted-foreground">Public</span>}</TableCell>
                      <TableCell>
                        <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs font-medium">{a.action}</span>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{a.target ?? '—'}</TableCell>
                      <TableCell className="max-w-md pr-4 font-mono text-xs break-all whitespace-normal text-muted-foreground">
                        {JSON.stringify(a.details)}
                      </TableCell>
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
