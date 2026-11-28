import { useId, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import type { ChainItem, TacticBody } from '@/api/types';
import { CHAIN_ITEMS, itemLabel } from '@/lib/labels';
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
        <div className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
          {CHAIN_ITEMS.map((c) => (
            <Label key={c} className="cursor-pointer items-start font-normal">
              <Checkbox checked={items.includes(c)} onCheckedChange={(v) => toggle(c, v === true)} className="mt-0.5" />
              <span className="grid gap-0.5">
                <span>{itemLabel(c)}</span>
                <span className="font-mono text-xs text-muted-foreground">{c}</span>
              </span>
            </Label>
          ))}
        </div>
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
