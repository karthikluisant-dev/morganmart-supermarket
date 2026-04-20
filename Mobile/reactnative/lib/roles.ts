import type { AuthUser } from './auth-context';

function has(user: AuthUser | null, role: string): boolean {
  if (!user) return false;
  return user.roles.some((r) => r.toLowerCase() === role.toLowerCase());
}

export function isAdmin(user: AuthUser | null) {
  return has(user, 'Admin');
}

export function isManager(user: AuthUser | null) {
  return has(user, 'Manager');
}

export function isRider(user: AuthUser | null) {
  return has(user, 'Rider');
}

export function isStaff(user: AuthUser | null) {
  return isAdmin(user) || isManager(user);
}
