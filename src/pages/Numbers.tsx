import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Api } from '../api/endpoints';
import type { NumberStatus } from '../api/types';
import { Pagination } from '../components/Pagination';
import { StatusBadge } from '../components/StatusBadge';
import { Empty, ErrorState, Loading } from '../components/States';
import { TimeAgo } from '../components/TimeAgo';
import { NUMBER_STATUSES, STATUS_LABELS } from '../lib/labels';
import { ago } from '../lib/format';

const PAGE_SIZE = 50;

export default function Numbers() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') as NumberStatus | null) ?? undefined;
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
    queryKey: ['numbers', { status, q, page }],
    queryFn: () => Api.numbers({ status, q: q || undefined, page }),
    placeholderData: keepPreviousData,
    refetchInterval: 5000,
  });

  return (
    <div className="page">
      <div className="page-head">
        <h1>Numbers</h1>
        {isFetching && <span className="spinner" aria-label="Refreshing" />}
      </div>

      <div className="toolbar">
        <div className="segmented" role="tablist" aria-label="Status filter">
          <button type="button" className={!status ? 'active' : ''} onClick={() => update({ status: undefined, page: undefined })}>
            All
          </button>
          {NUMBER_STATUSES.map((s) => (
            <button key={s} type="button" className={status === s ? 'active' : ''} onClick={() => update({ status: s, page: undefined })}>
              {STATUS_LABELS[s]}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="search"
          placeholder="Search number (0241, 233241, +233 24…)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search numbers"
        />
      </div>

      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data || data.items.length === 0 ? (
        <Empty>No numbers match.</Empty>
      ) : (
        <section className="card card-flush">
          <div className="table-wrap">
            <table className="table table-click">
              <thead>
                <tr>
                  <th>Number</th>
                  <th>Status</th>
                  <th className="num">Distinct reporters</th>
                  <th className="num">Unblocks</th>
                  <th>First reported</th>
                  <th>Last reported</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((n) => (
                  <tr
                    key={n.number}
                    tabIndex={0}
                    onClick={() => navigate(`/numbers/${encodeURIComponent(n.number)}`)}
                    onKeyDown={(e) => e.key === 'Enter' && navigate(`/numbers/${encodeURIComponent(n.number)}`)}
                  >
                    <td className="mono strong">{n.number}</td>
                    <td><StatusBadge status={n.status} /></td>
                    <td className="num">{n.distinct_reporters}</td>
                    <td className="num">{n.unblock_count}</td>
                    <td><TimeAgo iso={n.first_reported_at} /></td>
                    <td title={n.last_reported_at ?? ''}>{n.last_reported_at ? ago(n.last_reported_at) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={(p) => update({ page: String(p) })} />
        </section>
      )}
    </div>
  );
}
