import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { apiFetch, clearTokens, getToken, setTokens } from './api';
import { clearCachedCustomerId, setCachedCustomerId } from './customers';

export type AuthUser = {
  email: string;
  roles: string[];
  customerId?: number | null;
};

type LoginResponse = {
  token: string;
  refreshToken: string;
  user: AuthUser;
  expiresAt: string;
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; fullName: string; phone?: string }) => Promise<void>;
  loginWithGoogleIdToken: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
};

const USER_KEY = 'smartmart.auth.user';

const AuthContext = createContext<AuthContextValue | null>(null);

async function persistUser(user: AuthUser) {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
}

async function readPersistedUser(): Promise<AuthUser | null> {
  const raw = await SecureStore.getItemAsync(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const stored = await readPersistedUser();
        if (stored) setUser(stored);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function applyLogin(res: LoginResponse) {
    await setTokens(res.token, res.refreshToken);
    await persistUser(res.user);
    if (res.user.customerId) await setCachedCustomerId(res.user.customerId);
    setUser(res.user);
  }

  async function login(email: string, password: string) {
    const res = await apiFetch<LoginResponse>('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password },
    });
    await applyLogin(res);
  }

  async function register(input: { email: string; password: string; fullName: string; phone?: string }) {
    await apiFetch<{ message: string }>('/auth/register', {
      method: 'POST',
      auth: false,
      body: input,
    });
    await login(input.email, input.password);
  }

  async function loginWithGoogleIdToken(idToken: string) {
    const res = await apiFetch<LoginResponse>('/auth/google', {
      method: 'POST',
      auth: false,
      body: { idToken },
    });
    await applyLogin(res);
  }

  async function logout() {
    await clearTokens();
    await SecureStore.deleteItemAsync(USER_KEY);
    await clearCachedCustomerId();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, loginWithGoogleIdToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
