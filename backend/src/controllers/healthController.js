const mongoose = require('mongoose');
const { checkMLHealth } = require('../services/mlService');

const MONGO_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * GET /api/v1/health
 * Check Node server, MongoDB connection state, and Python ML service health.
 */
async function getHealth(req, res, next) {
  try {
    const mongoReadyState = mongoose.connection.readyState;
    const mongoConnected = mongoReadyState === 1;
    const mlHealth = await checkMLHealth();
    const isHealthy = mongoConnected && mlHealth.reachable && Boolean(mlHealth.model_loaded);

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: {
        node: {
          status: 'ok',
          uptime_seconds: Math.round(process.uptime()),
        },
        mongodb: {
          status: MONGO_STATES[mongoReadyState] || 'unknown',
          connected: mongoConnected,
        },
        ml_service: mlHealth,
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getHealth };
