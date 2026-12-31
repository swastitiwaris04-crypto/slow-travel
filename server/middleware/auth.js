import jwt from 'jsonwebtoken';

export const ADMIN_ROLES = ['admin', 'editor', 'hr', 'support'];

export const ROLE_PERMISSIONS = {
  admin: ['*'],
  editor: ['pages', 'services', 'blog', 'partners', 'testimonials', 'faqs', 'media', 'overview'],
  hr: ['careers', 'applications', 'overview'],
  support: ['enquiries', 'testimonials', 'overview']
};

export function hasAnyRole(user, allowed) {
  const roles = user?.roles || [];
  if (roles.includes('admin')) return true;
  return allowed.some(r => roles.includes(r));
}

export function isAdminStaff(user) {
  return hasAnyRole(user, ADMIN_ROLES);
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: 'Please log in' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Please log in' });
  }
}

export const requireRole = role => (req, res, next) =>
  req.user?.roles?.includes(role) ? next() : res.status(403).json({ error: 'Not allowed' });

export const requireAnyRole = (...allowed) => (req, res, next) =>
  hasAnyRole(req.user, allowed) ? next() : res.status(403).json({ error: 'You do not have permission for this section' });
