import { getProductionConfigError } from './config';

test('production configuration rejects a local API and reports required frontend values', () => {
  const error = getProductionConfigError('http://localhost:5000/api', '');

  expect(error).toMatch(/public HTTPS REACT_APP_API_BASE/);
  expect(error).toMatch(/REACT_APP_GOOGLE_CLIENT_ID/);
});

test('production configuration accepts a public HTTPS API and Google client ID', () => {
  expect(
    getProductionConfigError('https://api.example.com/api/', 'google-client-id')
  ).toBe('');
});
