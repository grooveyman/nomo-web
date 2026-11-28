import { useState, type FormEvent, type ReactNode } from 'react';
import { Modal } from './Modal';

/** Modal asking for a reason (required) or a note (optional). */
export function ReasonDialog({
  title,
  label = 'Reason',
  required = true,
  confirmLabel = 'Confirm',
  danger = false,
  children,
  onSubmit,
  onClose,
}: {
  title: string;
  label?: string;
  required?: boolean;
  confirmLabel?: string;
  danger?: boolean;
  children?: ReactNode;
  onSubmit: (text: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const invalid = required && !text.trim();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (invalid) return;
    setBusy(true);
    try {
      await onSubmit(text.trim());
      onClose();
    } catch {
      // the caller already showed a toast; keep the dialog open
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {children}
        <label className="field">
          <span>
            {label} {required ? <span className="req">*</span> : <span className="muted">(optional)</span>}
          </span>
          <textarea
            autoFocus
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={touched && invalid}
          />
          {touched && invalid && <span className="field-error">{label} is required</span>}
        </label>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={danger ? 'btn btn-danger' : 'btn btn-primary'} disabled={busy}>
            {busy ? 'Saving…' : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
