import type { ReactNode } from 'react';
import { Logo } from './Logo';
import { ThemeToggle } from './theme';

/** Centered shell for /login, /appeal and 404: quiet background, single card. */
export function AuthShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-muted/40">
      <header className="flex h-16 items-center justify-between px-6">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">{children}</div>
      </main>
      {footer && <footer className="px-6 pb-8 text-center text-sm text-muted-foreground">{footer}</footer>}
    </div>
  );
}
