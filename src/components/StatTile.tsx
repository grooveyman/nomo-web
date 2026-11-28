import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';

/** KPI card: label, large value, muted caption. */
export function StatTile({
  label,
  value,
  caption,
  icon,
  to,
}: {
  label: string;
  value: number | string | undefined;
  caption?: ReactNode;
  icon?: ReactNode;
  to?: string;
}) {
  const card = (
    <Card className={cn('h-full gap-3 shadow-xs', to && 'transition-colors hover:bg-muted/40')}>
      <CardHeader>
        <CardDescription className="font-medium">{label}</CardDescription>
        <CardTitle className="text-[2.75rem] leading-none font-semibold tracking-tight tabular">{value ?? '–'}</CardTitle>
        <CardAction className="text-muted-foreground [&_svg]:size-4">{to ? <ArrowUpRight /> : icon}</CardAction>
      </CardHeader>
      {caption && <CardFooter className="text-sm text-muted-foreground">{caption}</CardFooter>}
    </Card>
  );
  return to ? (
    <Link to={to} className="rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
      {card}
    </Link>
  ) : (
    card
  );
}
