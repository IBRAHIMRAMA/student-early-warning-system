const axios = require('axios');

function getMlServiceUrl() {
  return (process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
}

/**
 * Probe the Python FastAPI ML service /health endpoint.
 */
async function checkMLHealth() {
  const url = `${getMlServiceUrl()}/health`;
  try {
    const response = await axios.get(url, { timeout: 3000 });
    return {
      reachable: true,
      url,
      ...response.data,
    };
  } catch (error) {
    return {
      reachable: false,
      url,
      error: error.message,
    };
  }
}

/**
 * Send normalized 13 student features to FastAPI /predict.
 */
async function predictRisk(mlFeatures) {
  const url = `${getMlServiceUrl()}/predict`;
  try {
    const response = await axios.post(url, mlFeatures, {
      timeout: 5000,
      headers: { 'Content-Type': 'application/json' },
    });

    const { prediction, risk_probability: riskProbability } = response.data || {};
    if (typeof prediction !== 'number' || typeof riskProbability !== 'number') {
      const err = new Error('Invalid response format received from ML service');
      err.statusCode = 502;
      throw err;
    }

    return {
      prediction,
      risk_probability: riskProbability,
    };
  } catch (error) {
    if (error.statusCode) {
      throw error;
    }
    const detail = error.response?.data?.detail || error.message;
    const err = new Error(`ML service prediction failed: ${detail}`);
    err.statusCode = error.response ? 502 : 503;
    throw err;
  }
}

module.exports = {
  checkMLHealth,
  predictRisk,
};
