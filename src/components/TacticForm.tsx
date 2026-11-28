import { useId, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import type { ChainItem, TacticBody } from '@/api/types';
import { CHAIN_ITEMS, itemLabel } from '@/lib/labels';

/** The chain in time order (Part A4): bait before the call, the caller, then the action that moves money. */
const CHAIN_STAGES: { title: string; when: string; items: ChainItem[] }[] = [
  { title: 'Bait', when: 'SMS before the call', items: ['BAIT_FAKE_ALERT', 'BAIT_SMISHING'] },
  { title: 'Caller', when: 'when the call starts', items: ['CALLER_UNFAMILIAR', 'CALLER_HIDDEN', 'CALLER_LINKED_BAIT', 'CALLER_REPORTED'] },
  { title: 'Action', when: 'during or just after the call', items: ['ACTION_MENU_DURING_CALL', 'ACTION_AUTH_DURING_CALL', 'ACTION_AUTH_AFTER_CALL'] },
];
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';

/** name, required items (all 9 as checkboxes), bonus 20/40, English warning message. */
export function TacticForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<TacticBody>;
  submitLabel: string;
  onSubmit: (body: TacticBody) => Promise<unknown>;
  onCancel: () => void;
}) {
  const id = useId();
  const [name, setName] = useState(initial?.name ?? '');
  const [items, setItems] = useState<ChainItem[]>(initial?.required_items ?? []);
  const [bonus, setBonus] = useState<20 | 40>(initial?.bonus ?? 40);
  const [message, setMessage] = useState(initial?.messages?.en ?? '');
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);

  const errors = {
    name: !name.trim() ? 'Name is required' : null,
    items: items.length === 0 ? 'Pick at least one chain item' : null,
    message: !message.trim() ? 'English warning message is required' : null,
  };
  const invalid = Object.values(errors).some(Boolean);

  const toggle = (c: ChainItem, on: boolean) =>
    setItems((cur) => CHAIN_ITEMS.filter((x) => (x === c ? on : cur.includes(x))));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (invalid) return;
    setBusy(true);
    try {
      await onSubmit({ name: name.trim(), required_items: items, bonus, messages: { en: message.trim() } });
    } catch {
      /* caller toasts */
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="grid gap-6" onSubmit={submit}>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input
          id={`${id}-name`}
          autoFocus
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Job fee after call"
          aria-invalid={touched && !!errors.name}
        />
        {touched && errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">Required chain items</legend>
        <p className="text-xs text-muted-foreground">
          A scam always runs in this order: <b>bait</b> before the call, then the <b>caller</b>, then the <b>action</b> that moves money.
          The tactic fires when all ticked items happen in one incident on the phone.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {CHAIN_STAGES.map((stage, i) => (
            <div key={stage.title} className="grid content-start gap-2.5 rounded-lg border bg-muted/30 p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {i + 1}. {stage.title}
                <span className="block font-normal normal-case tracking-normal">{stage.when}</span>
              </div>
              {stage.items.map((c) => (
                <Label key={c} className="cursor-pointer items-start font-normal">
                  <Checkbox checked={items.includes(c)} onCheckedChange={(v) => toggle(c, v === true)} className="mt-0.5" />
                  <span className="grid gap-0.5">
                    <span>{itemLabel(c)}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">{c}</span>
                  </span>
                </Label>
              ))}
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
            <span className="font-medium">This tactic fires when: </span>
            {CHAIN_STAGES.map((s) => s.items.filter((c) => items.includes(c)))
              .filter((g) => g.length)
              .map((g) => g.map(itemLabel).join(' + '))
              .join('  →  ')}
          </div>
        )}
        {items.includes('CALLER_LINKED_BAIT') && !items.some((c) => c.startsWith('BAIT_')) && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            "Caller linked to the SMS" only happens after a bait SMS: consider ticking Fake credit alert or Scam SMS too.
          </p>
        )}
        {touched && errors.items && <p className="text-sm text-destructive">{errors.items}</p>}
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-1 text-sm font-medium">Score bonus</legend>
        <RadioGroup value={String(bonus)} onValueChange={(v) => setBonus(Number(v) as 20 | 40)} className="flex gap-6">
          {[20, 40].map((b) => (
            <Label key={b} className="cursor-pointer font-normal">
              <RadioGroupItem value={String(b)} /> +{b}
            </Label>
          ))}
        </RadioGroup>
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor={`${id}-msg`}>Warning message (English)</Label>
        <Textarea
          id={`${id}-msg`}
          rows={3}
          maxLength={300}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Scammers using this pattern ask you to send a fee after the call. Do not send money."
          aria-invalid={touched && !!errors.message}
        />
        <p className="text-xs text-muted-foreground">Shown on the phone when this tactic fires.</p>
        {touched && errors.message && <p className="text-sm text-destructive">{errors.message}</p>}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
