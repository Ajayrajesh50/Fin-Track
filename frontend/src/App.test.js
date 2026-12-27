import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import App from './App';
import Signup from './pages/Signup';

var mockApiClient;

jest.mock('axios', () => {
  mockApiClient = {
    get: jest.fn().mockResolvedValue({ data: [] }),
    post: jest.fn().mockResolvedValue({ data: {} }),
    put: jest.fn().mockResolvedValue({ data: {} }),
    delete: jest.fn().mockResolvedValue({ data: {} }),
    interceptors: { request: { use: jest.fn() } },
  };

  return {
    __esModule: true,
    default: {
      get: jest.fn(),
      create: jest.fn(() => mockApiClient),
    },
  };
});

jest.mock('./pages/Dashboard', () => () => null);
jest.mock('./components/Sidebar', () => () => null);

beforeEach(() => {
  localStorage.clear();
  axios.get.mockReset();
  mockApiClient.get.mockResolvedValue({ data: [] });
  mockApiClient.post.mockResolvedValue({ data: {} });
  mockApiClient.put.mockResolvedValue({ data: {} });
  mockApiClient.delete.mockResolvedValue({ data: {} });
});

test('keeps a valid saved session when the app starts', async () => {
  localStorage.setItem('token', 'saved-session-token');
  axios.get.mockResolvedValueOnce({ data: { user: { name: 'Ajay', email: 'ajay@example.com' } } });

  render(<App />);

  await waitFor(() => {
    expect(JSON.parse(localStorage.getItem('user')).name).toBe('Ajay');
  });
  expect(axios.get).toHaveBeenCalledWith(
    expect.stringContaining('/auth/validate'),
    { headers: { Authorization: 'Bearer saved-session-token' } }
  );
  expect(localStorage.getItem('token')).toBe('saved-session-token');
});

test('clears an invalid saved session and returns to sign in', async () => {
  localStorage.setItem('token', 'expired-session-token');
  axios.get.mockRejectedValueOnce({ response: { status: 401 } });

  render(<App />);

  expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
  expect(localStorage.getItem('token')).toBeNull();
});

test('email signup renders when Google OAuth is not configured', () => {
  const originalClientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;
  process.env.REACT_APP_GOOGLE_CLIENT_ID = '';

  render(
    <MemoryRouter>
      <Signup />
    </MemoryRouter>
  );

  expect(screen.getByRole('heading', { name: 'Create an account' })).toBeInTheDocument();

  if (originalClientId === undefined) {
    delete process.env.REACT_APP_GOOGLE_CLIENT_ID;
  } else {
    process.env.REACT_APP_GOOGLE_CLIENT_ID = originalClientId;
  }
});
