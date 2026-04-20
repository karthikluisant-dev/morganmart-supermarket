import { apiFetch } from './api';

export type RiderVehicleType = 0 | 1 | 2 | 3;

export const VEHICLE_LABEL: Record<number, string> = {
  0: 'Other',
  1: 'Bike',
  2: 'Scooter',
  3: 'Car',
};

export type Rider = {
  id: number;
  fullName: string;
  phone: string;
  email?: string | null;
  vehicleType: RiderVehicleType;
  vehicleNumber?: string | null;
  isAvailable: boolean;
  isActive: boolean;
  lastSeenAt?: string | null;
};

type PagedResult<T> = { items: T[]; total: number; page: number; pageSize: number };

export async function fetchActiveRiders(): Promise<Rider[]> {
  const res = await apiFetch<PagedResult<Rider>>(`/riders?page=1&pageSize=100`);
  return res.items.filter((r) => r.isActive);
}
