import { useState } from 'react';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { download } from '@/api/client';
import { PageHeader } from '@/components/PageHeader';
import { useToast } from '@/components/Toasts';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const COLUMNS = ['number', 'status', 'distinct_reporters', 'first_reported_at', 'last_reported_at', 'top_reason'];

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
    <div className="grid gap-6">
      <PageHeader title="Exports" description="Download data to block numbers on your network or share with partners" />
      <Card className="max-w-3xl shadow-xs">
        <CardHeader>
          <div className="flex items-start gap-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted/50">
              <FileSpreadsheet className="size-5" />
            </span>
            <div className="grid gap-1">
              <CardTitle className="text-base font-semibold">Confirmed scam numbers</CardTitle>
              <CardDescription>Every number currently confirmed, as CSV. Each export is recorded in the audit log.</CardDescription>
            </div>
          </div>
          <CardAction>
            <Button onClick={exportCsv} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <Download />}
              Download CSV
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-1.5">
            {COLUMNS.map((c) => (
              <code key={c} className="rounded-md border bg-muted/40 px-2 py-0.5 font-mono text-xs text-muted-foreground">
                {c}
              </code>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
