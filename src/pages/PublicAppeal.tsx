import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { Api } from '../api/endpoints';
import { Logo, ThemeToggle } from '../components/Layout';
import { errorMessage } from '../components/Toasts';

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
    <div className="auth-page">
      <div className="auth-corner">
        <ThemeToggle />
      </div>
      <div className="auth-card auth-card-wide">
        <Logo />
        {appealId ? (
          <div className="thanks">
            <div className="thanks-icon" aria-hidden>✓</div>
            <h1>Thank you</h1>
            <p>
              We have received your request. A reviewer will look at it and contact you at <strong>{contact}</strong>.
            </p>
            <p className="muted">
              Your appeal reference: <span className="mono strong">{appealId}</span>
            </p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setAppealId(null);
                setNumber('');
                setMessage('');
              }}
            >
              Submit another appeal
            </button>
          </div>
        ) : (
          <>
            <h1>Was your number wrongly listed?</h1>
            <p className="muted">
              Nomo warns people about phone numbers that others reported as scams. If your number was listed by mistake, tell us and
              a reviewer will check it. While we review, your number is marked as under review.
            </p>
            <form onSubmit={submit} className="form">
              <label className="field">
                <span>Your phone number <span className="req">*</span></span>
                <input
                  type="tel"
                  required
                  placeholder="024 123 4567 or +233241234567"
                  value={number}
                  onChange={(e) => {
                    setNumber(e.target.value);
                    setNumberError(null);
                  }}
                  aria-invalid={!!numberError}
                />
                {numberError && <span className="field-error">{numberError}</span>}
              </label>
              <label className="field">
                <span>How can we reach you? <span className="req">*</span></span>
                <input required placeholder="Phone or e-mail" value={contact} onChange={(e) => setContact(e.target.value)} />
              </label>
              <label className="field">
                <span>Tell us why this number is not a scam <span className="req">*</span></span>
                <textarea
                  required
                  rows={4}
                  placeholder="e.g. This is my pharmacy line. I call customers when their medicine is ready."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </label>
              {error && (
                <div className="inline-error" role="alert">
                  {error}
                </div>
              )}
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'Sending…' : 'Ask for a review'}
              </button>
            </form>
          </>
        )}
        <p className="muted small">
          Staff? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
