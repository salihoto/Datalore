import { Sparkles } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { CarouselLayout } from '@/components/auth/carousel-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { basicAuthRegister } from '@/lib/api/auth';
import { ApiError } from '@/lib/api/client';

const PASSWORD_RE =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,16}$/;

function validatePassword(p: string): string | null {
  if (!p) return 'Password is required.';
  if (!PASSWORD_RE.test(p)) {
    return 'Password must be 8–16 chars with upper, lower, digit, and special character.';
  }

  return null;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const passErr = validatePassword(password);
    if (passErr) {
      setError(passErr);

      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');

      return;
    }

    setSubmitting(true);
    try {
      await basicAuthRegister({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });
      setSuccess(
        'Account created. Check your email to verify, then sign in below.'
      );
      window.setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : 'Could not create account — please try again.';
      setError(msg);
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
          data-testid="create-user-form"
          onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="firstName">
              First Name <span className="text-destructive">*</span>
            </Label>
            <Input
              autoFocus
              id="firstName"
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Enter first name"
              required
              value={firstName}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="lastName">
              Last Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="lastName"
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Enter last name"
              required
              value={lastName}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="email">
              Email <span className="text-destructive">*</span>
            </Label>
            <Input
              autoComplete="email"
              id="email"
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter email"
              required
              type="email"
              value={email}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="password">
              Password <span className="text-destructive">*</span>
            </Label>
            <Input
              autoComplete="new-password"
              id="password"
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
              type="password"
              value={password}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="confirmPassword">
              Confirm Password <span className="text-destructive">*</span>
            </Label>
            <Input
              autoComplete="new-password"
              id="confirmPassword"
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm password"
              required
              type="password"
              value={confirmPassword}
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

          <Button
            data-testid="create-button"
            disabled={submitting}
            type="submit">
            {submitting ? 'Creating…' : 'Create Account'}
          </Button>
        </form>

        <div className="text-muted-foreground flex items-center justify-center gap-1 text-sm">
          <span>Already a user?</span>
          <Link
            className="text-primary font-medium hover:underline"
            data-testid="login"
            to="/login">
            Login
          </Link>
        </div>
      </div>
    </CarouselLayout>
  );
}
