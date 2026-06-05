import { Sparkles } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { CarouselLayout } from '@/components/auth/carousel-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/auth/auth-context';

interface LocationState {
  from?: { pathname: string };
}

export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as LocationState | null)?.from?.pathname ?? '/';

  const [email, setEmail] = useState('admin@open-metadata.org');
  const [password, setPassword] = useState('admin');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (auth.isAuthenticated) {
    return <Navigate replace to={from} />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await auth.login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not sign in — please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CarouselLayout>
      <div className="flex flex-col gap-6" data-testid="signin-page">
        <div
          aria-hidden
          className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-md"
          data-testid="brand-logo-image">
          <Sparkles className="size-5" />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome to Datalore
        </h1>

        <form
          className="flex flex-col gap-4"
          data-testid="login-form-container"
          onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2" data-testid="email">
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

          <div className="flex flex-col gap-2" data-testid="password">
            <div className="flex items-baseline justify-between">
              <Label htmlFor="password">
                Password <span className="text-destructive">*</span>
              </Label>
              <Link
                className="text-primary text-xs hover:underline"
                data-testid="forgot-password"
                to="/forgot-password">
                Forgot Password
              </Link>
            </div>
            <Input
              autoComplete="current-password"
              id="password"
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              type="password"
              value={password}
            />
          </div>

          {error ? (
            <p className="text-destructive text-sm" role="alert">
              {error}
            </p>
          ) : null}

          <Button data-testid="login" disabled={submitting} type="submit">
            {submitting ? 'Signing in…' : 'Sign In'}
          </Button>
        </form>

        <div className="text-muted-foreground flex items-center justify-center gap-1 text-sm">
          <span>New to the platform?</span>
          <Link
            className="text-primary font-medium hover:underline"
            data-testid="signup"
            to="/register">
            Create Account
          </Link>
        </div>
      </div>
    </CarouselLayout>
  );
}
