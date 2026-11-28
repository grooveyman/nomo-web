import { cn } from '@/lib/utils';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('flex size-8 items-center justify-center rounded-lg bg-foreground text-background', className)}>
      <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" aria-hidden>
        <path d="M12 2.5 4.5 5.6v5.6c0 4.6 3.1 8.6 7.5 9.8 4.4-1.2 7.5-5.2 7.5-9.8V5.6L12 2.5Z" fill="currentColor" />
        <path d="m8.8 12 2.2 2.2 4.3-4.6" stroke="var(--foreground)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="grid leading-tight">
        <span className="font-semibold tracking-tight">Nomo</span>
        <span className="text-xs text-muted-foreground">MoMo Fraud Shield</span>
      </span>
    </span>
  );
}
