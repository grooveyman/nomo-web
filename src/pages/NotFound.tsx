import { Link } from 'react-router-dom';
import { AuthShell } from '@/components/AuthShell';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <AuthShell>
      <div className="grid justify-items-center gap-4 text-center">
        <span className="font-mono text-sm text-muted-foreground">404</span>
        <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="text-muted-foreground">The page you’re looking for doesn’t exist.</p>
        <div className="flex gap-2">
          <Button asChild>
            <Link to="/">Go to dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/appeal">Appeal a listing</Link>
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
