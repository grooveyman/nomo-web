import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Modal } from './Modal';

/** Modal asking for a reason (required) or a note (optional). */
export function ReasonDialog({
  title,
  description,
  label = 'Reason',
  required = true,
  confirmLabel = 'Confirm',
  danger = false,
  children,
  onSubmit,
  onClose,
}: {
  title: string;
  description?: ReactNode;
  label?: string;
  required?: boolean;
  confirmLabel?: string;
  danger?: boolean;
  children?: ReactNode;
  onSubmit: (text: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const id = useId();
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
      // caller already showed a toast; keep the dialog open
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={title} description={description} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        {children}
        <div className="grid gap-2">
          <Label htmlFor={id}>
            {label}
            {required ? <span className="text-destructive">*</span> : <span className="font-normal text-muted-foreground">(optional)</span>}
          </Label>
          <Textarea
            id={id}
            autoFocus
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={touched && invalid}
            placeholder={required ? 'Why are you making this change?' : 'Add a note for the audit log'}
          />
          {touched && invalid && <p className="text-sm text-destructive">{label} is required</p>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant={danger ? 'destructive' : 'default'} disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </form>
    </Modal>
  );
}
