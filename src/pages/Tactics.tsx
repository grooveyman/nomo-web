import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Api } from '../api/endpoints';
import type { Tactic } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { ChainChips } from '../components/ChainChips';
import { Modal } from '../components/Modal';
import { StateBadge } from '../components/StatusBadge';
import { Empty, ErrorState, Loading } from '../components/States';
import { TacticForm } from '../components/TacticForm';
import { useToast } from '../components/Toasts';

export default function Tactics() {
  const { hasRole } = useAuth();
  const canEdit = hasRole('ADMIN', 'REVIEWER');
  const toast = useToast();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['tactics'],
    queryFn: Api.tactics,
    refetchInterval: 10_000,
  });

  async function patch(t: Tactic, p: { status?: 'ACTIVE' | 'INACTIVE'; bonus?: 20 | 40 }) {
    setBusyId(t.tactic_id);
    try {
      const updated = await Api.patchTactic(t.tactic_id, p);
      toast.success(
        p.status ? `“${updated.name}” is now ${updated.status.toLowerCase()}` : `“${updated.name}” bonus set to +${updated.bonus}`,
      );
      qc.invalidateQueries({ queryKey: ['tactics'] });
      qc.invalidateQueries({ queryKey: ['health'] });
    } catch (e) {
      toast.error(e);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page">
      <div className="page-head">
        <h1>Tactics</h1>
        {canEdit ? (
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            + New tactic
          </button>
        ) : (
          <span className="muted small">Read only</span>
        )}
      </div>

      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data?.items.length ? (
        <Empty>No tactics yet. Approve a tactic candidate on the Review page or create one.</Empty>
      ) : (
        <section className="card card-flush">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Required items</th>
                  <th>Bonus</th>
                  <th>Status</th>
                  <th className="num">Times fired</th>
                  <th className="num">False alarms</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t.tactic_id}>
                    <td>
                      <div className="strong">{t.name}</div>
                      <div className="muted small clamp" title={t.messages.en}>{t.messages.en}</div>
                    </td>
                    <td><ChainChips items={t.required_items} size="sm" /></td>
                    <td>
                      {canEdit ? (
                        <select
                          value={t.bonus}
                          disabled={busyId === t.tactic_id}
                          onChange={(e) => patch(t, { bonus: Number(e.target.value) as 20 | 40 })}
                          aria-label={`Bonus for ${t.name}`}
                        >
                          <option value={20}>+20</option>
                          <option value={40}>+40</option>
                        </select>
                      ) : (
                        <strong>+{t.bonus}</strong>
                      )}
                    </td>
                    <td>
                      {canEdit ? (
                        <label className="switch" title="Active / inactive">
                          <input
                            type="checkbox"
                            checked={t.status === 'ACTIVE'}
                            disabled={busyId === t.tactic_id}
                            onChange={(e) => patch(t, { status: e.target.checked ? 'ACTIVE' : 'INACTIVE' })}
                          />
                          <span className="switch-track" aria-hidden />
                          <span>{t.status === 'ACTIVE' ? 'Active' : 'Inactive'}</span>
                        </label>
                      ) : (
                        <StateBadge value={t.status} />
                      )}
                    </td>
                    <td className="num">{t.times_fired}</td>
                    <td className="num">{t.false_alarms}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {creating && (
        <Modal title="New tactic" onClose={() => setCreating(false)} wide>
          <TacticForm
            submitLabel="Create tactic"
            onCancel={() => setCreating(false)}
            onSubmit={async (body) => {
              try {
                const t = await Api.createTactic(body);
                toast.success(`Tactic “${t.name}” created`);
                setCreating(false);
                qc.invalidateQueries({ queryKey: ['tactics'] });
                qc.invalidateQueries({ queryKey: ['health'] });
              } catch (e) {
                toast.error(e);
                throw e;
              }
            }}
          />
        </Modal>
      )}
    </div>
  );
}
