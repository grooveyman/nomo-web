import { useState } from 'react';
import { mask } from '../lib/format';

/** Wallet numbers are masked; ADMIN and PARTNER can click to reveal. */
export function MaskedNumber({ number, canReveal }: { number: string | null; canReveal: boolean }) {
  const [shown, setShown] = useState(false);
  if (!number) return <span className="muted">—</span>;
  if (!canReveal) return <span className="mono">{mask(number)}</span>;
  return (
    <button
      type="button"
      className="link-button mono"
      onClick={() => setShown((s) => !s)}
      title={shown ? 'Hide number' : 'Click to reveal'}
    >
      {shown ? number : mask(number)}
    </button>
  );
}
