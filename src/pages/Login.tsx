import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { ApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { AuthShell } from '@/components/AuthShell';
import { errorMessage } from '@/components/Toasts';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

const DEMO_ACCOUNTS = [
  { email: 'admin@demo.momoshield', password: 'Admin123!', role: 'Admin' },
  { email: 'reviewer@demo.momoshield', password: 'Review123!', role: 'Reviewer' },
  { email: 'mtn@demo.momoshield', password: 'Partner123!', role: 'Partner · MTN' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? err.message || 'Wrong e-mail or password' : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      footer={
        <>
          Think your number was listed by mistake?{' '}
          <Link to="/appeal" className="font-medium text-foreground underline-offset-4 hover:underline">
            Request a review
          </Link>
        </>
      }
    >
      <Card className="shadow-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-semibold tracking-tight">Sign in to Nomo</CardTitle>
          <CardDescription>Oversight for reviewers and network partners</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertCircle />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" size="lg" className="w-full" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              Sign in
            </Button>
          </form>

          <div className="grid gap-3">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <Separator className="flex-1" />
              Demo accounts
              <Separator className="flex-1" />
            </div>
            <div className="grid gap-1">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(a.password);
                    setError(null);
                  }}
                  className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span className="grid">
                    <span className="font-medium">{a.role}</span>
                    <span className="text-xs text-muted-foreground">{a.email}</span>
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">{a.password}</span>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
