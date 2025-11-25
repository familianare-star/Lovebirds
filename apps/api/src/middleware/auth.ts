import type { RequestHandler } from 'express';
import type { UserRole } from '@lovebirds/shared';

export const requireAuth: RequestHandler = (req, res, next) => {
  if (req.isAuthenticated?.() && req.user) {
    return next();
  }
  return res.status(401).json({ message: 'Unauthorized' });
};

export const requireRoles = (roles: UserRole[]): RequestHandler => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
};
