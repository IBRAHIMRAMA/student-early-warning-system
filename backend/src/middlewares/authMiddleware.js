const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * protect — verifies Bearer JWT, attaches req.user, blocks unauthenticated requests.
 */
async function protect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication token is missing. Please sign in.',
    });
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).lean();
    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'The user belonging to this token no longer exists.',
      });
    }
    req.user = { ...user, id: user._id.toString() };
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid token. Please sign in again.',
      });
    }
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Your session has expired. Please sign in again.',
      });
    }
    return next(err);
  }
}

/**
 * optionalProtect — attaches req.user when a valid Bearer JWT is present,
 * but lets unauthenticated requests continue.
 */
async function optionalProtect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).lean();
    if (user) {
      req.user = { ...user, id: user._id.toString() };
    }
  } catch {
    // Ignore invalid/expired tokens: public registration continues as anonymous.
  }

  return next();
}

module.exports = { protect, optionalProtect };
