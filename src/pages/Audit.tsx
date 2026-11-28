import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Api } from '../api/endpoints';
import { Pagination } from '../components/Pagination';
import { Empty, ErrorState, Loading } from '../components/States';
import { TimeAgo } from '../components/TimeAgo';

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
    <div className="page">
      <div className="page-head">
        <h1>Audit log</h1>
        <span className="muted small">Newest first</span>
      </div>
      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data?.items.length ? (
        <Empty>No audit entries.</Empty>
      ) : (
        <section className="card card-flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Time</th><th>User</th><th>Action</th><th>Target</th><th>Details</th></tr>
              </thead>
              <tbody>
                {data.items.map((a, i) => (
                  <tr key={`${a.at}-${i}`}>
                    <td><TimeAgo iso={a.at} stacked /></td>
                    <td>{a.user_email ?? <span className="muted">system / public</span>}</td>
                    <td><span className="pill mono">{a.action}</span></td>
                    <td className="mono small">{a.target ?? '—'}</td>
                    <td><code className="json">{JSON.stringify(a.details)}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
        </section>
      )}
    </div>
  );
}
