import { useQuery } from '@tanstack/react-query';
import clsx from 'clsx';
import { Api } from '../api/endpoints';
import { ChainChips } from '../components/ChainChips';
import { Empty, ErrorState, Loading } from '../components/States';
import { TimeAgo } from '../components/TimeAgo';
import { adjClass, signed } from '../lib/labels';

export default function Sequences() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['sequences'],
    queryFn: Api.sequences,
    refetchInterval: 10_000,
  });

  return (
    <div className="page">
      <div className="page-head">
        <h1>Sequences</h1>
        <span className="muted small">Shared adjustments phones apply on top of their own score</span>
      </div>
      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data?.items.length ? (
        <Empty>No sequences seen yet.</Empty>
      ) : (
        <section className="card card-flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Signature</th>
                  <th className="num">Shared adjustment</th>
                  <th className="num">Responses</th>
                  <th className="num">Real scams</th>
                  <th className="num">False alarms</th>
                  <th className="num">Missed scams</th>
                  <th>Last seen</th>
                </tr>
              </thead>
              <tbody>
                {[...data.items]
                  .sort((a, b) => b.responses - a.responses)
                  .map((s) => (
                    <tr key={s.signature}>
                      <td><ChainChips signature={s.signature} size="sm" /></td>
                      <td className="num">
                        <span className={clsx('adj', adjClass(s.shared_adjustment))}>{signed(s.shared_adjustment)}</span>
                      </td>
                      <td className="num strong">{s.responses}</td>
                      <td className="num">{s.real_scams}</td>
                      <td className="num">{s.false_alarms}</td>
                      <td className="num">{s.missed_scams}</td>
                      <td><TimeAgo iso={s.last_seen_at} stacked /></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
