import { apiFetch, clearTokens, setTokens } from './api';

export type AuthUser = {
  email: string;
  roles: string[];
};

export type LoginResponse = {
  token: string;
  refreshToken: string;
  user: AuthUser;
  expiresAt: string;
};

export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await apiFetch<LoginResponse>('/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
  await setTokens(res.token, res.refreshToken);
  return res;
}

export async function register(input: {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}): Promise<void> {
  await apiFetch<{ message: string }>('/auth/register', {
    method: 'POST',
    auth: false,
    body: input,
  });
}

export async function logout(): Promise<void> {
  await clearTokens();
}
