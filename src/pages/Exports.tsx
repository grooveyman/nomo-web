import { useState, type ReactNode } from 'react';
import {
  Download, FileSpreadsheet, FileText, Gauge, Info, ListChecks, Loader2, PhoneOff, ShieldCheck, TriangleAlert, Users,
} from 'lucide-react';
import { download } from '@/api/client';
import { ExportPaths } from '@/api/endpoints';
import type { Network } from '@/api/types';
import { useAuth } from '@/auth/AuthContext';
import { NetworkBadge } from '@/components/NetworkBadge';
import { NetworkSelect } from '@/components/NetworkSelect';
import { PageHeader } from '@/components/PageHeader';
import { useToast } from '@/components/Toasts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { NETWORK_LABELS, isNetwork } from '@/lib/labels';

const CSV_COLUMNS = [
  'number', 'status', 'network', 'report_count', 'distinct_reporters', 'max_score', 'top_pattern',
  'first_reported_at', 'last_reported_at', 'top_reason',
];

const today = () => new Date().toISOString().slice(0, 10);
const fileName = (base: string, network: Network | undefined, ext: string) =>
  `${base}${network ? `-${network.toLowerCase()}` : ''}-${today()}.${ext}`;

function IconTile({ children }: { children: ReactNode }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-muted/50 [&_svg]:size-5">
      {children}
    </span>
  );
}

function Point({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground [&_svg]:size-4">
        {icon}
      </span>
      <div className="grid gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-sm text-muted-foreground">{children}</span>
      </div>
    </li>
  );
}

export default function Exports() {
  const toast = useToast();
  const { user } = useAuth();
  const isPartner = user?.role === 'PARTNER';
  const partnerNetwork = isPartner && isNetwork(user?.provider) ? user.provider : undefined;
  const [picked, setPicked] = useState<Network | undefined>(undefined);
  const network = isPartner ? partnerNetwork : picked;
  const [busy, setBusy] = useState<'xlsx' | 'csv' | null>(null);

  const scopeLabel = network ? `${NETWORK_LABELS[network]} numbers` : 'all networks';

  async function run(kind: 'xlsx' | 'csv') {
    setBusy(kind);
    const name =
      kind === 'xlsx' ? fileName('nomo-scam-report', network, 'xlsx') : fileName('confirmed-numbers', network, 'csv');
    try {
      await download(kind === 'xlsx' ? ExportPaths.reportXlsx(network) : ExportPaths.confirmedCsv(network), name);
      toast.success(`${name} downloaded`);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Telco reports"
        description="Scam numbers seen by Nomo users, ready to block on your network or share with your fraud team"
      />

      <div className="grid max-w-5xl gap-6 lg:grid-cols-5">
        <Card className="shadow-xs lg:col-span-3">
          <CardHeader>
            <div className="flex items-start gap-4">
              <IconTile>
                <FileSpreadsheet />
              </IconTile>
              <div className="grid gap-1">
                <CardTitle className="text-base font-semibold">Scam number report</CardTitle>
                <CardDescription>
                  Pick a network, then download. Every download is recorded in the audit log.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6">
            <div className="grid gap-2">
              <span className="text-sm font-medium">Network</span>
              {isPartner ? (
                <div className="flex flex-wrap items-center gap-3">
                  {partnerNetwork ? (
                    <NetworkBadge network={partnerNetwork} className="h-8 px-3 text-sm" />
                  ) : (
                    <span className="text-sm text-muted-foreground">No network set on your account</span>
                  )}
                  <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Info className="size-4" />
                    Partner accounts always get numbers on their own network.
                  </span>
                </div>
              ) : (
                <NetworkSelect value={picked} onChange={setPicked} className="w-full sm:w-56" label="Report network" />
              )}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button size="lg" onClick={() => run('xlsx')} disabled={busy !== null}>
                {busy === 'xlsx' ? <Loader2 className="animate-spin" /> : <Download />}
                Download Excel report
              </Button>
              <Button size="lg" variant="outline" onClick={() => run('csv')} disabled={busy !== null}>
                {busy === 'csv' ? <Loader2 className="animate-spin" /> : <FileText />}
                Download CSV
              </Button>
            </div>
            <p className="-mt-3 text-xs text-muted-foreground">
              Covering <span className="font-medium text-foreground">{scopeLabel}</span> as of today.
            </p>

            <div className="grid gap-3 rounded-lg border bg-muted/30 p-4">
              <span className="text-sm font-medium">Inside the Excel report</span>
              <ul className="grid gap-3">
                <Point icon={<ListChecks />} title="Summary by network">
                  Confirmed and watched numbers per network, with report counts.
                </Point>
                <Point icon={<ShieldCheck />} title="Confirmed numbers">
                  Blocked on every Nomo phone: calls from them are ended automatically.
                </Point>
                <Point icon={<TriangleAlert />} title="Watch list">
                  Numbers reported or under review that are not confirmed yet.
                </Point>
              </ul>
              <div className="grid gap-1.5 pt-1">
                <span className="text-xs text-muted-foreground">CSV columns (confirmed numbers only)</span>
                <div className="flex flex-wrap gap-1.5">
                  {CSV_COLUMNS.map((c) => (
                    <code key={c} className="rounded-md border bg-background px-2 py-0.5 font-mono text-xs text-muted-foreground">
                      {c}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid content-start gap-6 lg:col-span-2">
          <Card className="shadow-xs">
            <CardHeader>
              <div className="flex items-center gap-3">
                <IconTile>
                  <Users />
                </IconTile>
                <CardTitle className="text-base font-semibold">How a number becomes confirmed</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">3 or more different phones</span> report it within{' '}
                <span className="font-medium text-foreground">30 days</span>, and fewer than 2 people tap{' '}
                <span className="font-medium text-foreground">“I know this person”</span>. Reviewers can confirm or clear
                a number by hand, and owners can appeal.
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-xs">
            <CardHeader>
              <div className="flex items-center gap-3">
                <IconTile>
                  <Gauge />
                </IconTile>
                <CardTitle className="text-base font-semibold">Risk score</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="grid gap-3">
              <p className="text-sm text-muted-foreground">
                Computed on the phone for every call, from the scam pattern it matches.
              </p>
              <div className="grid gap-2">
                <div className="flex items-center gap-3 rounded-md border px-3 py-2">
                  <TriangleAlert className="size-4 shrink-0 text-[#D97706]" />
                  <span className="text-sm">
                    <span className="font-semibold tabular">50–90</span> <span className="text-muted-foreground">Warning shown</span>
                  </span>
                </div>
                <div className="flex items-center gap-3 rounded-md border px-3 py-2">
                  <PhoneOff className="size-4 shrink-0 text-[#DC2626]" />
                  <span className="text-sm">
                    <span className="font-semibold tabular">Above 90</span> <span className="text-muted-foreground">Call ended</span>
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
