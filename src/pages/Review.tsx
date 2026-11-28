import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, ChevronRight, Smartphone, X } from 'lucide-react';
import { ApiError } from '@/api/client';
import { Api } from '@/api/endpoints';
import type { Appeal, Candidate, Correction, NumberItem } from '@/api/types';
import { LevelBadge, StatusBadge } from '@/components/badges';
import { ChainChips } from '@/components/ChainChips';
import { Modal } from '@/components/Modal';
import { PageHeader } from '@/components/PageHeader';
import { ReasonDialog } from '@/components/ReasonDialog';
import { Empty, ErrorState, Loading } from '@/components/States';
import { TacticForm } from '@/components/TacticForm';
import { TimeAgo } from '@/components/TimeAgo';
import { useToast } from '@/components/Toasts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription, CardAction } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { adjClass, correctionSentence, humanize, signed } from '@/lib/labels';
import { cn } from '@/lib/utils';

type Tab = 'numbers' | 'corrections' | 'candidates' | 'appeals';
const REFRESH = 5000;

const ADJ_TEXT: Record<string, string> = { 'adj-pos': 'text-danger', 'adj-neg': 'text-success', 'adj-zero': 'text-muted-foreground' };
const adjText = (n: number) => ADJ_TEXT[adjClass(n)];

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
    { key: 'corrections', label: 'Sequence corrections', count: corrections.data?.total },
    { key: 'candidates', label: 'Tactic candidates', count: candidates.data?.total },
    { key: 'appeals', label: 'Appeals', count: appeals.data?.total },
    { key: 'numbers', label: 'Numbers under review', count: numbers.data?.total },
  ];

  return (
    <div className="grid gap-6">
      <PageHeader title="Review queue" description="Decisions that change what every phone does · refreshes every 5 seconds" />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })} className="gap-6">
        <TabsList className="h-auto flex-wrap">
          {tabs.map((t) => (
            <TabsTrigger key={t.key} value={t.key} className="gap-2 px-3 py-1.5">
              {t.label}
              <span
                className={cn(
                  'min-w-5 rounded-full px-1.5 text-xs leading-5 tabular',
                  (t.count ?? 0) > 0 ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground',
                )}
              >
                {t.count ?? '·'}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="corrections">
          <CorrectionsTab q={corrections} />
        </TabsContent>
        <TabsContent value="candidates">
          <CandidatesTab q={candidates} />
        </TabsContent>
        <TabsContent value="appeals">
          <AppealsTab q={appeals} />
        </TabsContent>
        <TabsContent value="numbers">
          <NumbersTab q={numbers} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface Q<T> { data?: { items: T[]; total: number }; error: unknown; isPending: boolean; refetch: () => unknown }

function guard<T>(q: Q<T>, emptyTitle: string, emptyText: string) {
  if (q.isPending) return <Loading rows={3} />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!q.data?.items.length)
    return (
      <Card className="shadow-xs">
        <Empty title={emptyTitle} icon={<Check />}>
          {emptyText}
        </Empty>
      </Card>
    );
  return null;
}

function NumbersTab({ q }: { q: Q<NumberItem> }) {
  const g = guard(q, 'Nothing under review', 'Numbers someone put under review, or that have an open appeal, show up here.');
  if (g) return g;
  return (
    <Card className="gap-0 py-0 shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="pl-4">Number</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Distinct reporters</TableHead>
            <TableHead className="text-right">Unblocks</TableHead>
            <TableHead>Last reported</TableHead>
            <TableHead className="pr-4" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {q.data!.items.map((n) => (
            <TableRow key={n.number}>
              <TableCell className="pl-4 font-mono font-medium">{n.number}</TableCell>
              <TableCell>
                <StatusBadge status={n.status} />
              </TableCell>
              <TableCell className="text-right tabular">{n.distinct_reporters}</TableCell>
              <TableCell className="text-right tabular">{n.unblock_count}</TableCell>
              <TableCell>
                <TimeAgo iso={n.last_reported_at} />
              </TableCell>
              <TableCell className="pr-4 text-right">
                <Button variant="ghost" size="sm" asChild>
                  <Link to={`/numbers/${encodeURIComponent(n.number)}`}>
                    Open <ChevronRight />
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function CorrectionsTab({ q }: { q: Q<Correction> }) {
  const toast = useToast();
  const qc = useQueryClient();
  const onError = useWriteErrors();
  const [dialog, setDialog] = useState<{ c: Correction; approve: boolean } | null>(null);

  const g = guard(q, 'No pending corrections', 'When several phones report missed scams or false alarms for a sequence, a correction appears here.');
  if (g) return g;

  async function decide(c: Correction, approve: boolean, note: string) {
    try {
      if (approve) await Api.approveCorrection(c.correction_id, note || undefined);
      else await Api.rejectCorrection(c.correction_id, note || undefined);
      toast.success(approve ? `Approved. Shared adjustment is now ${signed(c.proposed_adjustment)}` : 'Correction rejected');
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
      <div className="grid gap-4">
        {q.data!.items.map((c) => (
          <Card key={c.correction_id} className="shadow-xs">
            <CardHeader>
              <CardTitle className="flex items-baseline gap-3 text-lg font-semibold">
                <span className={cn('text-3xl tracking-tight tabular', adjText(c.delta))}>{signed(c.delta)}</span>
                <span className="text-base font-medium text-muted-foreground">
                  {correctionSentence(c.delta, c.distinct_devices, c.reason).replace(/^\S+ /, '')}
                </span>
              </CardTitle>
              <CardAction>
                <Badge variant="outline">{humanize(c.reason)}</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="grid gap-4">
              <ChainChips signature={c.signature} />
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted/50 px-4 py-3 text-sm">
                <span className="text-muted-foreground">Shared adjustment</span>
                <span className={cn('text-lg font-semibold tabular', adjText(c.current_adjustment))}>{signed(c.current_adjustment)}</span>
                <ArrowRight className="size-4 text-muted-foreground" />
                <span className={cn('text-lg font-semibold tabular', adjText(c.proposed_adjustment))}>{signed(c.proposed_adjustment)}</span>
              </div>
            </CardContent>
            <CardFooter className="justify-between gap-3 border-t">
              <span className="text-sm text-muted-foreground">
                Created <TimeAgo iso={c.created_at} />
              </span>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setDialog({ c, approve: false })}>
                  <X /> Reject
                </Button>
                <Button onClick={() => setDialog({ c, approve: true })}>
                  <Check /> Approve
                </Button>
              </div>
            </CardFooter>
          </Card>
        ))}
      </div>
      {dialog && (
        <ReasonDialog
          title={dialog.approve ? 'Approve correction' : 'Reject correction'}
          description={
            dialog.approve
              ? `Sets the shared adjustment to ${signed(dialog.c.proposed_adjustment)} and bumps the sync version. Phones pick it up on their next sync.`
              : 'The shared adjustment stays unchanged.'
          }
          label="Note"
          required={false}
          confirmLabel={dialog.approve ? 'Approve' : 'Reject'}
          onSubmit={(note) => decide(dialog.c, dialog.approve, note)}
          onClose={() => setDialog(null)}
        />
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

  const g = guard(q, 'No open candidates', 'New scam tactics reported by several phones show up here for approval.');
  if (g) return g;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['candidates'] });
    qc.invalidateQueries({ queryKey: ['tactics'] });
    qc.invalidateQueries({ queryKey: ['stats'] });
    qc.invalidateQueries({ queryKey: ['health'] });
  };

  return (
    <>
      <div className="grid gap-4">
        {q.data!.items.map((c) => (
          <Card key={c.candidate_id} className="shadow-xs">
            <CardHeader>
              <CardTitle className="text-lg font-semibold tracking-tight">{c.summary.replace(/_/g, ' ')}</CardTitle>
              <CardDescription className="flex items-center gap-1.5">
                <Smartphone className="size-3.5" />
                {c.distinct_devices} distinct phone{c.distinct_devices === 1 ? '' : 's'} · created <TimeAgo iso={c.created_at} />
              </CardDescription>
              <CardAction>
                <Badge variant="outline">{humanize(c.source)}</Badge>
              </CardAction>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-2">
                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Suggested required items</span>
                <ChainChips items={c.suggested_required_items} />
              </div>
              <div className="grid gap-2">
                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Examples ({Math.min(5, c.examples.length)})
                </span>
                <div className="grid gap-2 md:grid-cols-2">
                  {c.examples.slice(0, 5).map((ex, i) => (
                    <div key={i} className="grid content-start gap-3 rounded-lg border bg-muted/30 p-4 text-sm">
                      {ex.type === 'TACTIC_REPORT' ? (
                        <>
                          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
                            <dt className="text-muted-foreground">Channel</dt>
                            <dd>{humanize(ex.start_channel)}</dd>
                            <dt className="text-muted-foreground">Posed as</dt>
                            <dd>{humanize(ex.posed_as)}</dd>
                            <dt className="text-muted-foreground">Claim</dt>
                            <dd>{humanize(ex.claim)}</dd>
                            <dt className="text-muted-foreground">Asked to</dt>
                            <dd>{ex.asked_to.map(humanize).join(', ') || '—'}</dd>
                            <dt className="text-muted-foreground">Result</dt>
                            <dd>{humanize(ex.result)}</dd>
                          </dl>
                          {ex.description && <p className="leading-relaxed">“{ex.description}”</p>}
                          {ex.message_wording && (
                            <p className="rounded-md border border-dashed bg-background px-3 py-2 font-mono text-xs leading-relaxed text-muted-foreground">
                              {ex.message_wording}
                            </p>
                          )}
                          <TimeAgo iso={ex.occurred_at} className="text-xs" />
                        </>
                      ) : (
                        <>
                          <ChainChips items={ex.items} signature={ex.signature} size="sm" />
                          {ex.modifiers.length > 0 && <ChainChips items={ex.modifiers} size="sm" />}
                          <div className="flex flex-wrap items-center gap-3">
                            <LevelBadge level={ex.level} />
                            <span className="text-muted-foreground">
                              Score <span className="font-medium text-foreground tabular">{ex.score}</span>
                            </span>
                            <span className="text-muted-foreground">{humanize(ex.label_source)}</span>
                          </div>
                          <TimeAgo iso={ex.occurred_at} className="text-xs" />
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
            <CardFooter className="justify-end gap-2 border-t">
              <Button variant="outline" onClick={() => setRejecting(c)}>
                <X /> Reject
              </Button>
              <Button onClick={() => setApproving(c)}>
                <Check /> Approve as tactic
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {approving && (
        <Modal
          title="Approve as tactic"
          description={`${approving.summary.replace(/_/g, ' ')}. The tactic becomes active and phones receive it on their next sync.`}
          onClose={() => setApproving(null)}
          wide
        >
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
          description={rejecting.summary.replace(/_/g, ' ')}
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
        />
      )}
    </>
  );
}

function AppealsTab({ q }: { q: Q<Appeal> }) {
  const toast = useToast();
  const qc = useQueryClient();
  const onError = useWriteErrors();
  const [dialog, setDialog] = useState<{ a: Appeal; status: 'UPHELD' | 'REJECTED' } | null>(null);

  const g = guard(q, 'No open appeals', 'Appeals submitted on the public appeal page show up here.');
  if (g) return g;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        {q.data!.items.map((a) => (
          <Card key={a.appeal_id} className="shadow-xs">
            <CardHeader>
              <CardTitle>
                <Link className="font-mono text-lg font-semibold underline-offset-4 hover:underline" to={`/numbers/${encodeURIComponent(a.number)}`}>
                  {a.number}
                </Link>
              </CardTitle>
              <CardDescription>
                Submitted <TimeAgo iso={a.created_at} /> · {a.contact}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <p className="leading-relaxed">“{a.message}”</p>
            </CardContent>
            <CardFooter className="justify-end gap-2 border-t">
              <Button variant="outline" onClick={() => setDialog({ a, status: 'REJECTED' })}>
                <X /> Reject
              </Button>
              <Button onClick={() => setDialog({ a, status: 'UPHELD' })}>
                <Check /> Uphold
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
      {dialog && (
        <ReasonDialog
          title={dialog.status === 'UPHELD' ? 'Uphold appeal' : 'Reject appeal'}
          description={
            dialog.status === 'UPHELD'
              ? `${dialog.a.number} becomes Cleared and is removed from the block list.`
              : `${dialog.a.number} returns to the status it had before the appeal.`
          }
          label="Note"
          required={false}
          confirmLabel={dialog.status === 'UPHELD' ? 'Uphold' : 'Reject'}
          onClose={() => setDialog(null)}
          onSubmit={async (note) => {
            try {
              await Api.decideAppeal(dialog.a.appeal_id, dialog.status, note || undefined);
              toast.success(dialog.status === 'UPHELD' ? `Appeal upheld. ${dialog.a.number} is cleared` : 'Appeal rejected');
              qc.invalidateQueries({ queryKey: ['appeals'] });
              qc.invalidateQueries({ queryKey: ['numbers'] });
              qc.invalidateQueries({ queryKey: ['number', dialog.a.number] });
              qc.invalidateQueries({ queryKey: ['stats'] });
            } catch (e) {
              onError(e);
              throw e;
            }
          }}
        />
      )}
    </>
  );
}
