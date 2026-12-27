const isProduction = process.env.NODE_ENV === 'production';
const configuredApiBase = (process.env.REACT_APP_API_BASE || '').trim().replace(/\/+$/, '');
const googleClientId = process.env.REACT_APP_GOOGLE_CLIENT_ID || '';

export function getProductionConfigError(apiBase, clientId) {
  const missing = [];

  const normalizedApiBase = (apiBase || '').trim().replace(/\/+$/, '');
  if (!normalizedApiBase) {
    missing.push('REACT_APP_API_BASE');
  } else {
    try {
      const apiUrl = new URL(normalizedApiBase);
      const localHosts = ['localhost', '127.0.0.1', '[::1]'];
      if (
        apiUrl.protocol !== 'https:' ||
        localHosts.includes(apiUrl.hostname) ||
        apiUrl.pathname.replace(/\/+$/, '').split('/').pop() !== 'api' ||
        apiUrl.search ||
        apiUrl.hash
      ) {
        missing.push('a public HTTPS REACT_APP_API_BASE ending in /api');
      }
    } catch {
      missing.push('a valid REACT_APP_API_BASE URL');
    }
  }

  if (!clientId) {
    missing.push('REACT_APP_GOOGLE_CLIENT_ID');
  }

  return missing.length
    ? `Production configuration is incomplete. Set ${missing.join(' and ')} in the frontend hosting settings, then redeploy.`
    : '';
}

export const API_BASE_URL = configuredApiBase || 'http://localhost:5000/api';
export const GOOGLE_CLIENT_ID = googleClientId;
export const deploymentConfigError = isProduction
  ? getProductionConfigError(configuredApiBase, googleClientId)
  : '';
