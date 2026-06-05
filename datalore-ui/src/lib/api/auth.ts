import { api } from '@/lib/api/client';

export interface RegistrationRequest {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
}

export function basicAuthRegister(payload: RegistrationRequest): Promise<unknown> {
  return api('/api/v1/users/signup', {
    body: payload,
    method: 'POST',
  });
}

export function generatePasswordResetLink(email: string): Promise<unknown> {
  return api('/api/v1/users/generatePasswordResetLink', {
    body: { email },
    method: 'POST',
  });
}
