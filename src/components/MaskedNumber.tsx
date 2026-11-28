import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { mask } from '@/lib/format';

/** Wallet numbers are masked; ADMIN and PARTNER can click to reveal. */
export function MaskedNumber({ number, canReveal }: { number: string | null; canReveal: boolean }) {
  const [shown, setShown] = useState(false);
  if (!number) return <span className="text-muted-foreground">—</span>;
  if (!canReveal) return <span className="font-mono">{mask(number)}</span>;
  return (
    <button
      type="button"
      onClick={() => setShown((s) => !s)}
      className="group inline-flex items-center gap-1.5 rounded-sm font-mono hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      title={shown ? 'Hide number' : 'Reveal number'}
    >
      {shown ? number : mask(number)}
      {shown ? (
        <EyeOff className="size-3.5 text-muted-foreground" aria-hidden />
      ) : (
        <Eye className="size-3.5 text-muted-foreground" aria-hidden />
      )}
    </button>
  );
}
