function parseTrustProxy(value) {
  if (!value || value === 'false') {
    return false;
  }
  if (value === 'true') {
    return true;
  }

  const hops = Number(value);
  if (Number.isInteger(hops) && hops >= 0) {
    return hops;
  }

  throw new Error('TRUST_PROXY must be false, true, or a non-negative hop count');
}

function loadConfig(env = process.env) {
  const isProduction = env.NODE_ENV === 'production';
  const required = ['MONGO_URI', 'JWT_SECRET'];
  if (isProduction) {
    required.push('FRONTEND_URL', 'GOOGLE_CLIENT_ID', 'GMAIL_USER', 'GMAIL_PASSWORD');
  }

  const missing = required.filter((name) => !env[name]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }

  const frontendUrl = env.FRONTEND_URL || 'http://localhost:3000';
  let parsedFrontendUrl;
  try {
    parsedFrontendUrl = new URL(frontendUrl);
  } catch {
    throw new Error('FRONTEND_URL must be a valid absolute URL');
  }

  if (
    !['http:', 'https:'].includes(parsedFrontendUrl.protocol) ||
    parsedFrontendUrl.pathname !== '/' ||
    parsedFrontendUrl.search ||
    parsedFrontendUrl.hash
  ) {
    throw new Error('FRONTEND_URL must be an origin without a path, query, or fragment');
  }
  if (isProduction && parsedFrontendUrl.protocol !== 'https:') {
    throw new Error('FRONTEND_URL must use HTTPS in production');
  }

  return {
    frontendOrigin: parsedFrontendUrl.origin,
    trustProxy: parseTrustProxy(env.TRUST_PROXY),
  };
}

module.exports = loadConfig;
