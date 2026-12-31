export const ADMIN_ROLES = ['admin', 'editor', 'hr', 'support'];

export function isAdminStaff(user) {
  return Boolean(user?.roles?.some(r => ADMIN_ROLES.includes(r)));
}

/**
 * Returns the home route for a user by role priority:
 * admin (or admin-department staff) -> provider -> traveler -> '/'
 */
export function homeFor(user) {
  const roles = user?.roles || [];
  if (roles.some(r => ADMIN_ROLES.includes(r))) return '/admin';
  if (roles.includes('provider')) return '/dashboard';
  if (roles.includes('traveler')) return '/explore';
  return '/';
}

/**
 * Validates a ?next= redirect target so only internal single-slash paths are allowed.
 * Rejects protocol-relative URLs (//evil.com), external origins, backslashes, and auth pages.
 */
export function safeNext(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/')) return null;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null;
  if (trimmed.includes('://')) return null;
  if (trimmed === '/login' || trimmed === '/register' || trimmed.startsWith('/login?') || trimmed.startsWith('/register?')) {
    return null;
  }
  return trimmed;
}

export function firstName(user) {
  const name = String(user?.name || '').trim();
  if (!name) return 'traveler';
  return name.split(/\s+/)[0];
}
