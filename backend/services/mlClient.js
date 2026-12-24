const axios = require('axios');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: 'ml-client' },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/ml-client.log' })
  ]
});

const ML_SERVER_URL = process.env.ML_SERVER_URL || 'http://localhost:5001';
const REQUEST_TIMEOUT = parseInt(process.env.ML_REQUEST_TIMEOUT) || 30000;
const MAX_RETRIES = parseInt(process.env.ML_MAX_RETRIES) || 3;
const RETRY_DELAY = parseInt(process.env.ML_RETRY_DELAY) || 1000;

// Create axios instance with defaults
const mlClient = axios.create({
  baseURL: ML_SERVER_URL,
  timeout: REQUEST_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
  // Don't validate status codes - we handle them manually
  validateStatus: () => true
});

// Request interceptor - add request ID
mlClient.interceptors.request.use((config) => {
  config.headers['X-Request-ID'] = config.headers['X-Request-ID'] || require('uuid').v4();
  config.metadata = { startTime: Date.now() };
  logger.debug(`ML Request: ${config.method?.toUpperCase()} ${config.url}`);
  return config;
});

// Response interceptor - log response time
mlClient.interceptors.response.use((response) => {
  const duration = Date.now() - response.config.metadata?.startTime;
  logger.debug(`ML Response: ${response.status} ${response.config.url} (${duration}ms)`);
  return response;
}, (error) => {
  const duration = Date.now() - error.config?.metadata?.startTime;
  logger.warn(`ML Error: ${error.message} (${duration}ms)`);
  return Promise.reject(error);
});

/**
 * Retry wrapper with exponential backoff
 */
async function withRetry(fn, retries = MAX_RETRIES, delay = RETRY_DELAY) {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) throw error;

    // Only retry on network errors or 5xx
    const shouldRetry =
      !error.response ||
      error.code === 'ECONNREFUSED' ||
      error.code === 'ETIMEDOUT' ||
      (error.response && error.response.status >= 500);

    if (!shouldRetry) throw error;

    logger.warn(`Retrying in ${delay}ms... (${retries} retries left) - ${error.message}`);
    await new Promise(resolve => setTimeout(resolve, delay));
    return withRetry(fn, retries - 1, delay * 2);
  }
}

/**
 * Classify a single text for threats
 */
async function classifyThreat(text, context = {}) {
  const fn = async () => {
    const response = await mlClient.post('/classify', { text, context });

    if (response.status >= 400) {
      const error = new Error(response.data?.error || 'Classification failed');
      error.response = response;
      error.status = response.status;
      throw error;
    }

    return response.data;
  };

  return withRetry(fn);
}

/**
 * Batch classify multiple texts
 */
async function batchClassify(texts, context = {}) {
  const fn = async () => {
    const response = await mlClient.post('/batch-classify', { texts, context });

    if (response.status >= 400) {
      const error = new Error(response.data?.error || 'Batch classification failed');
      error.response = response;
      error.status = response.status;
      throw error;
    }

    return response.data.results;
  };

  return withRetry(fn);
}

/**
 * Health check for ML server
 */
async function healthCheck() {
  try {
    const response = await mlClient.get('/health', { timeout: 5000 });
    return {
      status: response.data.status,
      classifier: response.data.classifier,
      healthy: response.status === 200 && response.data.status === 'healthy'
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      healthy: false,
      error: error.message
    };
  }
}

/**
 * Readiness check
 */
async function readyCheck() {
  try {
    const response = await mlClient.get('/ready', { timeout: 5000 });
    return {
      ready: response.data.ready,
      status: response.status === 200 ? 'ready' : 'not_ready'
    };
  } catch (error) {
    return {
      ready: false,
      error: error.message
    };
  }
}

module.exports = {
  classifyThreat,
  batchClassify,
  healthCheck,
  readyCheck,
  mlClient // Expose for advanced usage
};