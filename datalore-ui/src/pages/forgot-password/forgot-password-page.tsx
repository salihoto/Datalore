import { Sparkles } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { generatePasswordResetLink } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await generatePasswordResetLink(email.trim());
      setSuccess('A reset link has been sent to your email.');
    } catch (err) {
      const msg =
        err instanceof ApiError && err.status === 424
          ? 'Email could not be sent. Contact your administrator.'
          : err instanceof Error
            ? err.message
            : 'Email not found.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="from-muted to-background flex min-h-screen items-center justify-center bg-gradient-to-br px-6 py-12"
      data-testid="forgot-password-container">
      <Card className="w-full max-w-md">
        <CardContent className="flex flex-col gap-6 p-10">
          <div className="flex flex-col items-center gap-4">
            <div
              aria-hidden
              className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-md"
              data-testid="brand-logo-image">
              <Sparkles className="size-5" />
            </div>
            <div className="flex flex-col items-center gap-1 text-center">
              <h1 className="text-2xl font-semibold tracking-tight">
                Forgot your password?
              </h1>
              <p className="text-muted-foreground text-sm">
                Enter your registered email to get a password reset link.
              </p>
            </div>
          </div>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">
                Email <span className="text-destructive">*</span>
              </Label>
              <Input
                autoComplete="email"
                autoFocus
                id="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
                type="email"
                value={email}
              />
            </div>

            {error ? (
              <p className="text-destructive text-sm" role="alert">
                {error}
              </p>
            ) : null}
            {success ? (
              <p className="text-sm text-emerald-600" role="status">
                {success}
              </p>
            ) : null}

            <Button disabled={submitting} type="submit">
              {submitting ? 'Sending…' : 'Send Login Link'}
            </Button>
          </form>

          <div className="flex justify-center">
            <Link
              className="text-primary text-sm hover:underline"
              data-testid="go-back-button"
              to="/login">
              Go back to Login page
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
