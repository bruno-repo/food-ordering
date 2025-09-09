const jwt = require('jsonwebtoken');
const { getDb } = require('../database/init');

const JWT_SECRET = process.env.JWT_SECRET || 'slooze-secret-key';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }

    req.user = user;
    next();
  });
};

const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const rolePermissions = {
      'admin': ['all'],
      'manager': ['view_restaurants', 'create_order', 'checkout', 'cancel_order'],
      'member': ['view_restaurants', 'create_order']
    };

    const userPermissions = rolePermissions[req.user.role] || [];
    
    if (!userPermissions.includes('all') && !userPermissions.includes(permission)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action' });
    }

    next();
  };
};

const countryAccessControl = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role === 'admin') {
    return next();
  }

  req.userCountryId = req.user.country_id;
  next();
};

module.exports = {
  authenticateToken,
  requireRole,
  requirePermission,
  countryAccessControl
}; 