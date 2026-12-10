const jwt = require('jsonwebtoken');
const Joi = require('joi');
const User = require('../models/User');

function signToken(userId) {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function userResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
  };
}

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(6).required(),
  department: Joi.string().trim().allow('').optional(),
  role: Joi.string().valid('advisor', 'admin').optional(),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().min(1).required(),
});

/**
 * POST /api/v1/auth/register
 */
async function register(req, res, next) {
  try {
    const { error, value } = registerSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details.map((d) => d.message),
      });
    }

    // Check for duplicate email
    const existing = await User.findOne({ email: value.email });
    if (existing) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'An account with this email address already exists.',
      });
    }

    // Only an authenticated admin may assign a role explicitly;
    // every other registration is forced to the default 'advisor' role.
    const isAdmin = Boolean(req.user && req.user.role === 'admin');
    const role = isAdmin && value.role ? value.role : 'advisor';

    const user = await User.create({
      name: value.name,
      email: value.email,
      password: value.password,
      role,
      department: value.department || 'Computer Science',
    });

    const token = signToken(user._id);

    return res.status(201).json({
      token,
      user: userResponse(user),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/v1/auth/login
 */
async function login(req, res, next) {
  try {
    const { error, value } = loginSchema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        details: error.details.map((d) => d.message),
      });
    }

    const user = await User.findOne({ email: value.email }).select('+password');
    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(value.password);
    if (!isMatch) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(user._id);

    return res.status(200).json({
      token,
      user: userResponse(user),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/v1/auth/me  (protected)
 */
async function getMe(req, res, next) {
  try {
    const userId = req.user._id || req.user.id;
    const user = await User.findById(userId).lean();
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Authenticated user no longer exists.',
      });
    }
    return res.status(200).json({ user: userResponse(user) });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, getMe };
