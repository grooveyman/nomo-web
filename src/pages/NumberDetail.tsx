import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/client';
import { Api } from '../api/endpoints';
import type { NumberStatus } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { ChainChips } from '../components/ChainChips';
import { LevelBadge } from '../components/LevelBadge';
import { ReasonDialog } from '../components/ReasonDialog';
import { StateBadge, StatusBadge } from '../components/StatusBadge';
import { Empty, ErrorState, Loading } from '../components/States';
import { TimeAgo } from '../components/TimeAgo';
import { useToast } from '../components/Toasts';
import { STATUS_LABELS, humanize } from '../lib/labels';

const ACTIONS: { status: NumberStatus; label: string; cls: string }[] = [
  { status: 'CONFIRMED', label: 'Confirm', cls: 'btn btn-danger' },
  { status: 'UNDER_REVIEW', label: 'Put under review', cls: 'btn btn-info' },
  { status: 'CLEARED', label: 'Clear', cls: 'btn btn-success' },
];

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

  if (isPending) return <Loading />;
  if (error && !data) return <ErrorState error={error} onRetry={refetch} />;
  const d = data!;

  return (
    <div className="page">
      <Link to="/numbers" className="back-link">
        ‹ All numbers
      </Link>
      <section className="card detail-head">
        <div>
          <h1 className="mono">{d.number}</h1>
          <div className="detail-meta">
            <StatusBadge status={d.status} />
            <span><strong>{d.report_count}</strong> reports</span>
            <span><strong>{d.distinct_reporters}</strong> distinct reporters</span>
            <span><strong>{d.unblock_count}</strong> unblocks</span>
          </div>
          <div className="detail-meta muted small">
            <span>First reported <TimeAgo iso={d.first_reported_at} /></span>
            <span>Last reported <TimeAgo iso={d.last_reported_at} /></span>
          </div>
        </div>
        {canAct && (
          <div className="detail-actions">
            {ACTIONS.filter((a) => a.status !== d.status).map((a) => (
              <button key={a.status} type="button" className={a.cls} onClick={() => setAction(a.status)}>
                {a.label}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="card card-flush">
        <h2 className="card-pad">Reports ({d.reports.length})</h2>
        {d.reports.length === 0 ? (
          <Empty>No reports.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Time</th><th>Source</th><th>Reason</th><th>Level</th><th>Signature</th><th>Device</th></tr>
              </thead>
              <tbody>
                {d.reports.map((r, i) => (
                  <tr key={i}>
                    <td><TimeAgo iso={r.occurred_at} stacked /></td>
                    <td>{humanize(r.source)}</td>
                    <td>{humanize(r.reason)}</td>
                    <td><LevelBadge level={r.level} /></td>
                    <td><ChainChips signature={r.signature} size="sm" /></td>
                    <td className="mono">{r.device_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card card-flush">
          <h2 className="card-pad">Unblocks ({d.unblocks.length})</h2>
          {d.unblocks.length === 0 ? (
            <Empty>No one unblocked this number.</Empty>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Time</th><th>Signature</th><th>Device</th></tr></thead>
                <tbody>
                  {d.unblocks.map((u, i) => (
                    <tr key={i}>
                      <td><TimeAgo iso={u.occurred_at} stacked /></td>
                      <td><ChainChips signature={u.signature} size="sm" /></td>
                      <td className="mono">{u.device_id}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card">
          <h2>Appeals ({d.appeals.length})</h2>
          {d.appeals.length === 0 ? (
            <Empty>No appeals.</Empty>
          ) : (
            <ul className="stack">
              {d.appeals.map((a) => (
                <li key={a.appeal_id} className="sub-card">
                  <div className="row-between">
                    <StateBadge value={a.status} />
                    <TimeAgo iso={a.created_at} />
                  </div>
                  <p className="quote">{a.message}</p>
                  <div className="muted small">Contact: {a.contact}</div>
                  {a.decided_by && (
                    <div className="muted small">
                      Decided by {a.decided_by} {a.decided_at && <TimeAgo iso={a.decided_at} />}
                      {a.note && <> · “{a.note}”</>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="card">
        <h2>History</h2>
        {d.history.length === 0 ? (
          <Empty>No status changes yet.</Empty>
        ) : (
          <ol className="timeline">
            {d.history.map((h, i) => (
              <li key={i}>
                <div className="timeline-row">
                  {h.from_status ? <StatusBadge status={h.from_status} /> : <span className="muted">New</span>}
                  <span aria-hidden>→</span>
                  <StatusBadge status={h.to_status} />
                  <span className="muted">by {h.by}</span>
                  <span className="spacer" />
                  <TimeAgo iso={h.at} />
                </div>
                {h.reason && <div className="timeline-reason">{h.reason}</div>}
              </li>
            ))}
          </ol>
        )}
      </section>

      {action && (
        <ReasonDialog
          title={`${ACTIONS.find((a) => a.status === action)?.label} ${d.number}`}
          confirmLabel={ACTIONS.find((a) => a.status === action)?.label}
          danger={action === 'CONFIRMED'}
          onSubmit={(reason) => changeStatus(action, reason)}
          onClose={() => setAction(null)}
        >
          <p className="muted">
            Status will change from <StatusBadge status={d.status} /> to <StatusBadge status={action} />. Phones receive it on next sync.
          </p>
        </ReasonDialog>
      )}
    </div>
  );
}
