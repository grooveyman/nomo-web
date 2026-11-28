import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Target } from 'lucide-react';
import { Api } from '@/api/endpoints';
import type { Tactic } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { StateBadge } from '@/components/badges';
import { ChainChips } from '@/components/ChainChips';
import { Modal } from '@/components/Modal';
import { PageHeader } from '@/components/PageHeader';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TacticForm } from '@/components/TacticForm';
import { useToast } from '@/components/Toasts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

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
    <div className="grid gap-6">
      <PageHeader
        title="Tactics"
        description="Learned scam tactics that add to a phone’s risk score when all required items occur"
        actions={
          canEdit ? (
            <Button onClick={() => setCreating(true)}>
              <Plus /> New tactic
            </Button>
          ) : (
            <Badge variant="outline">Read only</Badge>
          )
        }
      />

      {isPending ? (
        <Loading />
      ) : error && !data ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <Card className="gap-0 py-0 shadow-xs">
          {!data?.items.length ? (
            <Empty title="No tactics yet" icon={<Target />}>
              Approve a tactic candidate in the review queue{canEdit ? ', or create one' : ''}.
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Name</TableHead>
                  <TableHead>Required items</TableHead>
                  <TableHead>Bonus</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Times fired</TableHead>
                  <TableHead className="pr-4 text-right">False alarms</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((t) => (
                  <TableRow key={t.tactic_id}>
                    <TableCell className="max-w-sm pl-4 whitespace-normal">
                      <div className="font-medium">{t.name}</div>
                      <div className="line-clamp-2 text-sm text-muted-foreground" title={t.messages.en}>
                        {t.messages.en}
                      </div>
                    </TableCell>
                    <TableCell>
                      <ChainChips items={t.required_items} size="sm" />
                    </TableCell>
                    <TableCell>
                      {canEdit ? (
                        <Select
                          value={String(t.bonus)}
                          disabled={busyId === t.tactic_id}
                          onValueChange={(v) => patch(t, { bonus: Number(v) as 20 | 40 })}
                        >
                          <SelectTrigger size="sm" className="w-20" aria-label={`Bonus for ${t.name}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="20">+20</SelectItem>
                            <SelectItem value="40">+40</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="font-medium tabular">+{t.bonus}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {canEdit ? (
                        <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
                          <Switch
                            checked={t.status === 'ACTIVE'}
                            disabled={busyId === t.tactic_id}
                            onCheckedChange={(on) => patch(t, { status: on ? 'ACTIVE' : 'INACTIVE' })}
                            aria-label={`${t.name} active`}
                          />
                          {t.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                        </label>
                      ) : (
                        <StateBadge value={t.status} />
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular">{t.times_fired}</TableCell>
                    <TableCell className="pr-4 text-right tabular">{t.false_alarms}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {creating && (
        <Modal title="New tactic" description="Phones receive it on their next sync." onClose={() => setCreating(false)} wide>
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
