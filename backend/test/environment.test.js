const assert = require('node:assert/strict');
const test = require('node:test');
const loadConfig = require('../config/environment');

const productionEnv = {
  NODE_ENV: 'production',
  MONGO_URI: 'mongodb+srv://database.example/finance',
  JWT_SECRET: 'a'.repeat(48),
  FRONTEND_URL: 'https://finance.example.com',
  GOOGLE_CLIENT_ID: 'client-id',
  GMAIL_USER: 'finance@example.com',
  GMAIL_PASSWORD: 'app-password',
  TRUST_PROXY: '1',
};

test('production configuration requires HTTPS and all enabled auth integrations', () => {
  const config = loadConfig(productionEnv);

  assert.equal(config.frontendOrigin, 'https://finance.example.com');
  assert.equal(config.trustProxy, 1);
  assert.throws(
    () => loadConfig({ ...productionEnv, FRONTEND_URL: 'http://finance.example.com' }),
    /HTTPS in production/
  );
  assert.throws(
    () => loadConfig({ ...productionEnv, GMAIL_PASSWORD: '' }),
    /GMAIL_PASSWORD/
  );
});

test('development configuration defaults to local frontend and no trusted proxy', () => {
  const config = loadConfig({
    MONGO_URI: 'mongodb://localhost:27017/finance-tracker',
    JWT_SECRET: 'a'.repeat(48),
  });

  assert.equal(config.frontendOrigin, 'http://localhost:3000');
  assert.equal(config.trustProxy, false);
});
