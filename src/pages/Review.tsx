import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { ApiError } from '../api/client';
import { Api } from '../api/endpoints';
import type { Appeal, Candidate, Correction } from '../api/types';
import { ChainChips } from '../components/ChainChips';
import { LevelBadge } from '../components/LevelBadge';
import { Modal } from '../components/Modal';
import { ReasonDialog } from '../components/ReasonDialog';
import { StatusBadge } from '../components/StatusBadge';
import { Empty, ErrorState, Loading } from '../components/States';
import { TacticForm } from '../components/TacticForm';
import { TimeAgo } from '../components/TimeAgo';
import { useToast } from '../components/Toasts';
import { adjClass, correctionSentence, humanize, signed } from '../lib/labels';

type Tab = 'numbers' | 'corrections' | 'candidates' | 'appeals';
const REFRESH = 5000;

/** Toast an error; on 409 (someone else decided) also refetch the lists. */
function useWriteErrors() {
  const toast = useToast();
  const qc = useQueryClient();
  return (e: unknown) => {
    toast.error(e);
    if (e instanceof ApiError && e.status === 409) qc.invalidateQueries();
  };
}

export default function Review() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'corrections';

  const numbers = useQuery({ queryKey: ['numbers', { status: 'UNDER_REVIEW', page: 1 }], queryFn: () => Api.numbers({ status: 'UNDER_REVIEW' }), refetchInterval: REFRESH });
  const corrections = useQuery({ queryKey: ['corrections', 'PENDING'], queryFn: () => Api.corrections('PENDING'), refetchInterval: REFRESH });
  const candidates = useQuery({ queryKey: ['candidates', 'OPEN'], queryFn: () => Api.candidates('OPEN'), refetchInterval: REFRESH });
  const appeals = useQuery({ queryKey: ['appeals', 'OPEN'], queryFn: () => Api.appeals('OPEN'), refetchInterval: REFRESH });

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'numbers', label: 'Numbers under review', count: numbers.data?.total },
    { key: 'corrections', label: 'Sequence corrections', count: corrections.data?.total },
    { key: 'candidates', label: 'Tactic candidates', count: candidates.data?.total },
    { key: 'appeals', label: 'Appeals', count: appeals.data?.total },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <h1>Review queue</h1>
        <span className="muted small">Refreshes every 5 s</span>
      </div>
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            className={clsx('tab', tab === t.key && 'active')}
            onClick={() => setParams({ tab: t.key }, { replace: true })}
          >
            {t.label}
            <span className={clsx('tab-count', (t.count ?? 0) > 0 && 'tab-count-hot')}>{t.count ?? '…'}</span>
          </button>
        ))}
      </div>

      {tab === 'numbers' && <NumbersTab q={numbers} />}
      {tab === 'corrections' && <CorrectionsTab q={corrections} />}
      {tab === 'candidates' && <CandidatesTab q={candidates} />}
      {tab === 'appeals' && <AppealsTab q={appeals} />}
    </div>
  );
}

interface Q<T> { data?: { items: T[]; total: number }; error: unknown; isPending: boolean; refetch: () => unknown }

function guard<T>(q: Q<T>, empty: string) {
  if (q.isPending) return <Loading />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data?.items.length) return <Empty>{empty}</Empty>;
  return null;
}

function NumbersTab({ q }: { q: Q<import('../api/types').NumberItem> }) {
  const g = guard(q, 'No numbers are under review.');
  if (g) return g;
  return (
    <section className="card card-flush">
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Number</th><th>Status</th><th className="num">Distinct reporters</th><th className="num">Unblocks</th><th>Last reported</th><th /></tr>
          </thead>
          <tbody>
            {q.data!.items.map((n) => (
              <tr key={n.number}>
                <td className="mono strong">
                  <Link to={`/numbers/${encodeURIComponent(n.number)}`}>{n.number}</Link>
                </td>
                <td><StatusBadge status={n.status} /></td>
                <td className="num">{n.distinct_reporters}</td>
                <td className="num">{n.unblock_count}</td>
                <td><TimeAgo iso={n.last_reported_at} /></td>
                <td>
                  <Link className="btn btn-ghost btn-sm" to={`/numbers/${encodeURIComponent(n.number)}`}>
                    Open ›
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function CorrectionsTab({ q }: { q: Q<Correction> }) {
  const toast = useToast();
  const qc = useQueryClient();
  const onError = useWriteErrors();
  const [dialog, setDialog] = useState<{ c: Correction; approve: boolean } | null>(null);

  const g = guard(q, 'No pending sequence corrections.');
  if (g) return g;

  async function decide(c: Correction, approve: boolean, note: string) {
    try {
      if (approve) await Api.approveCorrection(c.correction_id, note || undefined);
      else await Api.rejectCorrection(c.correction_id, note || undefined);
      toast.success(approve ? `Approved: shared adjustment is now ${signed(c.proposed_adjustment)}` : 'Correction rejected');
      qc.invalidateQueries({ queryKey: ['corrections'] });
      qc.invalidateQueries({ queryKey: ['sequences'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
      qc.invalidateQueries({ queryKey: ['health'] });
    } catch (e) {
      onError(e);
      throw e;
    }
  }

  return (
    <>
      <ul className="cards">
        {q.data!.items.map((c) => (
          <li key={c.correction_id} className="card review-card">
            <ChainChips signature={c.signature} />
            <div className="correction-line">
              <span className={clsx('delta', adjClass(c.delta))}>{signed(c.delta)}</span>
              <span>{correctionSentence(c.delta, c.distinct_devices, c.reason)}</span>
            </div>
            <div className="adj-change">
              Shared adjustment
              <span className={clsx('adj', adjClass(c.current_adjustment))}>{signed(c.current_adjustment)}</span>
              <span aria-hidden>→</span>
              <span className={clsx('adj', adjClass(c.proposed_adjustment))}>{signed(c.proposed_adjustment)}</span>
            </div>
            <div className="row-between">
              <span className="muted small">
                {humanize(c.reason)} · created <TimeAgo iso={c.created_at} />
              </span>
              <div className="btn-row">
                <button type="button" className="btn btn-ghost" onClick={() => setDialog({ c, approve: false })}>
                  Reject
                </button>
                <button type="button" className="btn btn-primary" onClick={() => setDialog({ c, approve: true })}>
                  Approve
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {dialog && (
        <ReasonDialog
          title={dialog.approve ? 'Approve correction' : 'Reject correction'}
          label="Note"
          required={false}
          confirmLabel={dialog.approve ? 'Approve' : 'Reject'}
          onSubmit={(note) => decide(dialog.c, dialog.approve, note)}
          onClose={() => setDialog(null)}
        >
          <p className="muted">
            {dialog.approve
              ? `Sets the shared adjustment to ${signed(dialog.c.proposed_adjustment)} and increases sync_version; phones get it on next sync.`
              : 'The shared adjustment stays unchanged.'}
          </p>
        </ReasonDialog>
      )}
    </>
  );
}

function CandidatesTab({ q }: { q: Q<Candidate> }) {
  const toast = useToast();
  const qc = useQueryClient();
  const onError = useWriteErrors();
  const [approving, setApproving] = useState<Candidate | null>(null);
  const [rejecting, setRejecting] = useState<Candidate | null>(null);

  const g = guard(q, 'No open tactic candidates.');
  if (g) return g;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['candidates'] });
    qc.invalidateQueries({ queryKey: ['tactics'] });
    qc.invalidateQueries({ queryKey: ['stats'] });
    qc.invalidateQueries({ queryKey: ['health'] });
  };

  return (
    <>
      <ul className="cards">
        {q.data!.items.map((c) => (
          <li key={c.candidate_id} className="card review-card">
            <div className="row-between">
              <h3 className="candidate-summary">{c.summary}</h3>
              <span className="pill">{humanize(c.source)}</span>
            </div>
            <div className="muted">
              Reported by <strong>{c.distinct_devices}</strong> distinct phone{c.distinct_devices === 1 ? '' : 's'} · created{' '}
              <TimeAgo iso={c.created_at} />
            </div>
            <div>
              <span className="label">Suggested required items</span>
              <ChainChips items={c.suggested_required_items} />
            </div>
            <details className="examples" open>
              <summary>Examples ({c.examples.length})</summary>
              <ul className="stack">
                {c.examples.slice(0, 5).map((ex, i) => (
                  <li key={i} className="sub-card">
                    {ex.type === 'TACTIC_REPORT' ? (
                      <>
                        <dl className="kv">
                          <dt>Channel</dt><dd>{humanize(ex.start_channel)}</dd>
                          <dt>Posed as</dt><dd>{humanize(ex.posed_as)}</dd>
                          <dt>Claim</dt><dd>{humanize(ex.claim)}</dd>
                          <dt>Asked to</dt><dd>{ex.asked_to.map(humanize).join(', ') || '—'}</dd>
                          <dt>Result</dt><dd>{humanize(ex.result)}</dd>
                        </dl>
                        {ex.description && <p className="quote">{ex.description}</p>}
                        {ex.message_wording && <p className="wording mono">{ex.message_wording}</p>}
                        <div className="muted small"><TimeAgo iso={ex.occurred_at} /></div>
                      </>
                    ) : (
                      <>
                        <ChainChips items={ex.items} signature={ex.signature} size="sm" />
                        {ex.modifiers.length > 0 && <ChainChips items={ex.modifiers} size="sm" />}
                        <div className="row-gap">
                          <LevelBadge level={ex.level} />
                          <span>Score <strong>{ex.score}</strong></span>
                          <span className="muted">{humanize(ex.label_source)}</span>
                          <span className="spacer" />
                          <TimeAgo iso={ex.occurred_at} />
                        </div>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </details>
            <div className="btn-row btn-row-end">
              <button type="button" className="btn btn-ghost" onClick={() => setRejecting(c)}>
                Reject
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setApproving(c)}>
                Approve…
              </button>
            </div>
          </li>
        ))}
      </ul>

      {approving && (
        <Modal title={`Approve candidate: ${approving.summary}`} onClose={() => setApproving(null)} wide>
          <TacticForm
            initial={{ required_items: approving.suggested_required_items, bonus: 40 }}
            submitLabel="Approve and activate"
            onCancel={() => setApproving(null)}
            onSubmit={async (body) => {
              try {
                const t = await Api.approveCandidate(approving.candidate_id, body);
                toast.success(`Tactic “${t.name}” is now active`);
                setApproving(null);
                refresh();
              } catch (e) {
                onError(e);
                throw e;
              }
            }}
          />
        </Modal>
      )}
      {rejecting && (
        <ReasonDialog
          title="Reject candidate"
          label="Note"
          required={false}
          confirmLabel="Reject"
          onClose={() => setRejecting(null)}
          onSubmit={async (note) => {
            try {
              await Api.rejectCandidate(rejecting.candidate_id, note || undefined);
              toast.success('Candidate rejected');
              refresh();
            } catch (e) {
              onError(e);
              throw e;
            }
          }}
        >
          <p className="muted">{rejecting.summary}</p>
        </ReasonDialog>
      )}
    </>
  );
}

function AppealsTab({ q }: { q: Q<Appeal> }) {
  const toast = useToast();
  const qc = useQueryClient();
  const onError = useWriteErrors();
  const [dialog, setDialog] = useState<{ a: Appeal; status: 'UPHELD' | 'REJECTED' } | null>(null);

  const g = guard(q, 'No open appeals.');
  if (g) return g;

  return (
    <>
      <ul className="cards">
        {q.data!.items.map((a) => (
          <li key={a.appeal_id} className="card review-card">
            <div className="row-between">
              <Link className="mono strong big" to={`/numbers/${encodeURIComponent(a.number)}`}>
                {a.number}
              </Link>
              <TimeAgo iso={a.created_at} />
            </div>
            <p className="quote">{a.message}</p>
            <div className="row-between">
              <span className="muted">Contact: {a.contact}</span>
              <div className="btn-row">
                <button type="button" className="btn btn-ghost" onClick={() => setDialog({ a, status: 'REJECTED' })}>
                  Reject
                </button>
                <button type="button" className="btn btn-success" onClick={() => setDialog({ a, status: 'UPHELD' })}>
                  Uphold
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {dialog && (
        <ReasonDialog
          title={dialog.status === 'UPHELD' ? `Uphold appeal for ${dialog.a.number}` : `Reject appeal for ${dialog.a.number}`}
          label="Note"
          required={false}
          confirmLabel={dialog.status === 'UPHELD' ? 'Uphold' : 'Reject'}
          onClose={() => setDialog(null)}
          onSubmit={async (note) => {
            try {
              await Api.decideAppeal(dialog.a.appeal_id, dialog.status, note || undefined);
              toast.success(dialog.status === 'UPHELD' ? `Appeal upheld: ${dialog.a.number} is cleared` : 'Appeal rejected');
              qc.invalidateQueries({ queryKey: ['appeals'] });
              qc.invalidateQueries({ queryKey: ['numbers'] });
              qc.invalidateQueries({ queryKey: ['number', dialog.a.number] });
              qc.invalidateQueries({ queryKey: ['stats'] });
            } catch (e) {
              onError(e);
              throw e;
            }
          }}
        >
          <p className="muted">
            {dialog.status === 'UPHELD'
              ? 'The number becomes CLEARED.'
              : 'The number returns to its status before the appeal.'}
          </p>
        </ReasonDialog>
      )}
    </>
  );
}
