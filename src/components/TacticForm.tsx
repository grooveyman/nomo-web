import { useState, type FormEvent } from 'react';
import type { ChainItem, TacticBody } from '../api/types';
import { CHAIN_ITEMS, itemLabel } from '../lib/labels';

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

  const toggle = (c: ChainItem) =>
    setItems((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : CHAIN_ITEMS.filter((x) => cur.includes(x) || x === c)));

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
    <form className="form" onSubmit={submit}>
      <label className="field">
        <span>Name <span className="req">*</span></span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Job fee after call" />
        {touched && errors.name && <span className="field-error">{errors.name}</span>}
      </label>

      <fieldset className="field">
        <legend>Required chain items <span className="req">*</span></legend>
        <div className="checkbox-grid">
          {CHAIN_ITEMS.map((c) => (
            <label key={c} className="checkbox">
              <input type="checkbox" checked={items.includes(c)} onChange={() => toggle(c)} />
              <span>
                {itemLabel(c)}
                <span className="mono muted tiny"> {c}</span>
              </span>
            </label>
          ))}
        </div>
        {touched && errors.items && <span className="field-error">{errors.items}</span>}
      </fieldset>

      <fieldset className="field">
        <legend>Bonus</legend>
        <div className="radio-row">
          {([20, 40] as const).map((b) => (
            <label key={b} className="radio">
              <input type="radio" name="bonus" checked={bonus === b} onChange={() => setBonus(b)} /> +{b}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span>English warning message <span className="req">*</span></span>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Scammers using this pattern ask you to send a fee after the call. Do not send money."
        />
        {touched && errors.message && <span className="field-error">{errors.message}</span>}
      </label>

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
