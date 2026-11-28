import { useState } from 'react';
import { download } from '../api/client';
import { useToast } from '../components/Toasts';

export default function Exports() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function exportCsv() {
    setBusy(true);
    try {
      await download('/v1/exports/confirmed.csv', 'confirmed-numbers.csv');
      toast.success('confirmed-numbers.csv downloaded');
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>Exports</h1>
      </div>
      <section className="card export-card">
        <h2>Confirmed scam numbers</h2>
        <p className="muted">
          A CSV of every confirmed number, for blocking at the network or sharing with partners. Each export is written to the audit
          log.
        </p>
        <p className="muted small">
          Columns: <code>number, status, distinct_reporters, first_reported_at, last_reported_at, top_reason</code>
        </p>
        <button type="button" className="btn btn-primary btn-lg" onClick={exportCsv} disabled={busy}>
          {busy ? 'Preparing…' : '⬇ Download CSV'}
        </button>
      </section>
    </div>
  );
}
