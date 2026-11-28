import { useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, RotateCcw } from 'lucide-react';
import { Api } from '@/api/endpoints';
import type { ChainItem } from '@/api/types';
import { ChainChips } from '@/components/ChainChips';
import { Modal } from '@/components/Modal';
import { PageHeader } from '@/components/PageHeader';
import { errorMessage, useToast } from '@/components/Toasts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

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

function Control({
  title,
  description,
  children,
  action,
  result,
}: {
  title: string;
  description: ReactNode;
  children?: ReactNode;
  action: ReactNode;
  result: Result;
}) {
  return (
    <Card className="shadow-xs">
      <CardHeader>
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        <CardDescription className="leading-relaxed">{description}</CardDescription>
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
      <CardFooter className="mt-auto flex-col items-stretch gap-3 border-t">
        <div>{action}</div>
        {result && (
          <pre
            className={cn(
              'overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-xs leading-relaxed',
              result.ok ? 'border-l-2 border-l-success' : 'border-l-2 border-l-danger',
            )}
            data-testid="result"
          >
            {JSON.stringify(result.body, null, 2)}
          </pre>
        )}
      </CardFooter>
    </Card>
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

  const spin = (key: string) => busy === key && <Loader2 className="animate-spin" />;

  return (
    <div className="grid gap-6">
      <PageHeader title="Demo control" description="Drive the live demo. Each action shows the API response below it." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Control
          title="Simulate reports"
          description="Creates reports for a number from distinct phones. Three distinct reporters confirm it."
          result={results.reports ?? null}
          action={
            <Button
              disabled={busy === 'reports' || !number.trim() || count < 1}
              onClick={() => run('reports', () => Api.simulateReports(number.trim(), count), `Simulated ${count} reports for ${number}`)}
            >
              {spin('reports')} Simulate reports
            </Button>
          }
        >
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <div className="grid gap-2">
              <Label htmlFor="sim-number">Number</Label>
              <Input id="sim-number" className="font-mono" value={number} onChange={(e) => setNumber(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sim-count">Count</Label>
              <Input id="sim-count" type="number" min={1} max={20} value={count} onChange={(e) => setCount(Math.min(20, Math.max(1, Math.trunc(Number(e.target.value)) || 1)))} />
            </div>
          </div>
        </Control>

        <Control
          title="Reset demo data"
          description="Restores the seed data and sets the sync version back to 1. Use before every demo."
          result={results.reset ?? null}
          action={
            <Button variant="destructive" disabled={busy === 'reset'} onClick={() => setConfirmReset(true)}>
              {busy === 'reset' ? <Loader2 className="animate-spin" /> : <RotateCcw />} Reset demo data
            </Button>
          }
        />

        <Control
          title="Simulate missed scams"
          description="Three phones report “I was scammed” after a low warning. A pending +10 correction appears in the review queue."
          result={results.missed ?? null}
          action={
            <Button variant="outline" disabled={busy === 'missed'} onClick={() => run('missed', () => Api.simulateOutcomes(MISSED), 'Simulated 3 missed scams')}>
              {spin('missed')} Simulate missed scams
            </Button>
          }
        >
          <ChainChips signature={MISSED.signature} size="sm" />
        </Control>

        <Control
          title="Simulate false alarms"
          description="Three phones say “I know this person” after a high warning. A pending −10 correction appears in the review queue."
          result={results.false ?? null}
          action={
            <Button variant="outline" disabled={busy === 'false'} onClick={() => run('false', () => Api.simulateOutcomes(FALSE_ALARM), 'Simulated 3 false alarms')}>
              {spin('false')} Simulate false alarms
            </Button>
          }
        >
          <ChainChips signature={FALSE_ALARM.signature} size="sm" />
        </Control>
      </div>

      {confirmReset && (
        <Modal
          title="Reset demo data?"
          description="This deletes everything created since the seed (reports, alerts, decisions and tactics) and restores the demo data."
          onClose={() => setConfirmReset(false)}
        >
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmReset(false);
                run('reset', Api.demoReset, 'Demo data reset');
              }}
            >
              Reset
            </Button>
          </DialogFooter>
        </Modal>
      )}
    </div>
  );
}
