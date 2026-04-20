import * as SecureStore from 'expo-secure-store';
import { apiFetch, ApiError } from './api';

export type Customer = {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
};

export type CreateCustomerInput = {
  fullName: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  city?: string | null;
};

const CUSTOMER_ID_KEY = 'smartmart.customerId';

export async function getCachedCustomerId(): Promise<number | null> {
  const raw = await SecureStore.getItemAsync(CUSTOMER_ID_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export async function setCachedCustomerId(id: number): Promise<void> {
  await SecureStore.setItemAsync(CUSTOMER_ID_KEY, String(id));
}

export async function clearCachedCustomerId(): Promise<void> {
  await SecureStore.deleteItemAsync(CUSTOMER_ID_KEY);
}

export async function fetchCustomerByPhone(phone: string): Promise<Customer | null> {
  try {
    return await apiFetch<Customer>(`/customers/by-phone/${encodeURIComponent(phone)}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export function createCustomer(input: CreateCustomerInput) {
  return apiFetch<Customer>('/customers', { method: 'POST', body: input });
}

export async function resolveOrCreateCustomer(input: CreateCustomerInput): Promise<number> {
  const cached = await getCachedCustomerId();
  if (cached) return cached;
  const existing = await fetchCustomerByPhone(input.phone);
  const id = existing ? existing.id : (await createCustomer(input)).id;
  await setCachedCustomerId(id);
  return id;
}
