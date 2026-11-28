import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CircleCheck, Loader2 } from 'lucide-react';
import { ApiError } from '@/api/client';
import { Api } from '@/api/endpoints';
import { AuthShell } from '@/components/AuthShell';
import { errorMessage } from '@/components/Toasts';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function PublicAppeal() {
  const [number, setNumber] = useState('');
  const [contact, setContact] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [numberError, setNumberError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [appealId, setAppealId] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNumberError(null);
    setBusy(true);
    try {
      const res = await Api.submitAppeal(number.trim(), contact.trim(), message.trim());
      setAppealId(res.appeal_id);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_NUMBER') setNumberError('Please enter a valid Ghana number');
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      footer={
        <>
          Staff member?{' '}
          <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <Card className="shadow-sm">
        {appealId ? (
          <CardContent className="grid justify-items-center gap-4 py-6 text-center" data-testid="thanks">
            <span className="flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
              <CircleCheck className="size-6" />
            </span>
            <div className="grid gap-2">
              <h1 className="text-xl font-semibold tracking-tight">Request received</h1>
              <p className="text-muted-foreground">
                A reviewer will look at your number and contact you at <span className="font-medium text-foreground">{contact}</span>.
              </p>
            </div>
            <div className="grid w-full gap-1 rounded-lg border bg-muted/40 px-4 py-3">
              <span className="text-xs text-muted-foreground">Reference</span>
              <span className="font-mono text-sm font-medium break-all">{appealId}</span>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setAppealId(null);
                setNumber('');
                setMessage('');
              }}
            >
              Submit another request
            </Button>
          </CardContent>
        ) : (
          <>
            <CardHeader>
              <CardTitle className="text-xl font-semibold tracking-tight">Was your number listed by mistake?</CardTitle>
              <CardDescription className="leading-relaxed">
                Nomo warns people about numbers others reported as scams. Tell us why yours is genuine and a reviewer will check it. Your
                number is marked as under review in the meantime.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="number">Your phone number</Label>
                  <Input
                    id="number"
                    type="tel"
                    required
                    placeholder="024 123 4567"
                    value={number}
                    onChange={(e) => {
                      setNumber(e.target.value);
                      setNumberError(null);
                    }}
                    aria-invalid={!!numberError}
                  />
                  {numberError && (
                    <p className="text-sm text-destructive" data-testid="number-error">
                      {numberError}
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="contact">How can we reach you?</Label>
                  <Input id="contact" required placeholder="Phone number or e-mail" value={contact} onChange={(e) => setContact(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="message">Why is this number not a scam?</Label>
                  <Textarea
                    id="message"
                    required
                    rows={4}
                    placeholder="e.g. This is my pharmacy line. I call customers when their medicine is ready."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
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
                  Request a review
                </Button>
              </form>
            </CardContent>
          </>
        )}
      </Card>
    </AuthShell>
  );
}
