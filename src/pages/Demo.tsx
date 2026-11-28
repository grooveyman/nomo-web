import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Api } from '../api/endpoints';
import type { ChainItem } from '../api/types';
import { ChainChips } from '../components/ChainChips';
import { Modal } from '../components/Modal';
import { useToast, errorMessage } from '../components/Toasts';

type Result = { ok: boolean; body: unknown } | null;

const MISSED = {
  signature: 'CALLER_UNFAMILIAR>ACTION_AUTH_AFTER_CALL',
  items: ['CALLER_UNFAMILIAR', 'ACTION_AUTH_AFTER_CALL'] as ChainItem[],
  modifiers: [],
  level: 'LOW' as const,
  outcome: 'MISSED_SCAM',
  label_source: 'I_WAS_SCAMMED',
  count: 3,
};

const FALSE_ALARM = {
  signature: 'CALLER_UNFAMILIAR>ACTION_AUTH_DURING_CALL',
  items: ['CALLER_UNFAMILIAR', 'ACTION_AUTH_DURING_CALL'] as ChainItem[],
  modifiers: [],
  level: 'HIGH' as const,
  outcome: 'FALSE_ALARM',
  label_source: 'USER_KNOW_PERSON',
  count: 3,
};

function ResultBox({ result }: { result: Result }) {
  if (!result) return null;
  return (
    <pre className={result.ok ? 'result result-ok' : 'result result-err'}>
      {typeof result.body === 'string' ? result.body : JSON.stringify(result.body, null, 2)}
    </pre>
  );
}

function Control({ title, description, children, result }: { title: string; description: ReactNode; children: ReactNode; result: Result }) {
  return (
    <section className="card demo-card">
      <h2>{title}</h2>
      <div className="muted">{description}</div>
      <div className="demo-controls">{children}</div>
      <ResultBox result={result} />
    </section>
  );
}

export default function Demo() {
  const toast = useToast();
  const qc = useQueryClient();
  const [results, setResults] = useState<Record<string, Result>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [number, setNumber] = useState('+233241234567');
  const [count, setCount] = useState(3);

  async function run(key: string, fn: () => Promise<unknown>, success: string) {
    setBusy(key);
    try {
      const body = await fn();
      setResults((r) => ({ ...r, [key]: { ok: true, body } }));
      toast.success(success);
      qc.invalidateQueries();
    } catch (e) {
      setResults((r) => ({ ...r, [key]: { ok: false, body: { error: errorMessage(e) } } }));
      toast.error(e);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>Demo control</h1>
        <span className="muted small">Each button shows the API response under it</span>
      </div>

      <div className="grid-2">
        <Control
          title="Reset demo data"
          description="Restores the seed data and sets sync_version back to 1."
          result={results.reset ?? null}
        >
          <button type="button" className="btn btn-danger" disabled={busy === 'reset'} onClick={() => setConfirmReset(true)}>
            {busy === 'reset' ? 'Resetting…' : 'Reset demo data'}
          </button>
        </Control>

        <Control
          title="Simulate reports"
          description="Creates reports from distinct phones. 3 distinct reporters confirm a number."
          result={results.reports ?? null}
        >
          <label className="field field-inline">
            <span>Number</span>
            <input className="mono" value={number} onChange={(e) => setNumber(e.target.value)} />
          </label>
          <label className="field field-inline field-narrow">
            <span>Count</span>
            <input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Number(e.target.value))} />
          </label>
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy === 'reports' || !number.trim() || count < 1}
            onClick={() => run('reports', () => Api.simulateReports(number.trim(), count), `Simulated ${count} reports for ${number}`)}
          >
            {busy === 'reports' ? 'Sending…' : 'Simulate reports'}
          </button>
        </Control>

        <Control
          title="Simulate missed scams"
          description={
            <>
              3 phones say “I was scammed” after a LOW warning on <ChainChips signature={MISSED.signature} size="sm" />. A PENDING +10
              correction appears in Review.
            </>
          }
          result={results.missed ?? null}
        >
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy === 'missed'}
            onClick={() => run('missed', () => Api.simulateOutcomes(MISSED), 'Simulated 3 missed scams')}
          >
            {busy === 'missed' ? 'Sending…' : 'Simulate missed scams'}
          </button>
        </Control>

        <Control
          title="Simulate false alarms"
          description={
            <>
              3 phones say “I know this person” after a HIGH warning on <ChainChips signature={FALSE_ALARM.signature} size="sm" />. A
              PENDING −10 correction appears in Review.
            </>
          }
          result={results.false ?? null}
        >
          <button
            type="button"
            className="btn btn-primary"
            disabled={busy === 'false'}
            onClick={() => run('false', () => Api.simulateOutcomes(FALSE_ALARM), 'Simulated 3 false alarms')}
          >
            {busy === 'false' ? 'Sending…' : 'Simulate false alarms'}
          </button>
        </Control>
      </div>

      {confirmReset && (
        <Modal title="Reset demo data?" onClose={() => setConfirmReset(false)}>
          <p>This deletes everything created since the seed (reports, alerts, decisions, tactics) and restores the demo data.</p>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                setConfirmReset(false);
                run('reset', Api.demoReset, 'Demo data reset');
              }}
            >
              Reset
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
