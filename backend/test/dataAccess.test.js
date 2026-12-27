const assert = require('node:assert/strict');
const { once } = require('node:events');
const test = require('node:test');
const express = require('express');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret-with-more-than-thirty-two-characters';

const Income = require('../models/Income');
const User = require('../models/User');
const app = express();
app.use(express.json());
app.use('/api/auth', require('../routes/authRoutes'));
app.use('/api/income', require('../routes/incomeRoutes'));
app.use('/api/expenses', require('../routes/expenseRoutes'));
app.use('/api/budgets', require('../routes/budgetRoutes'));
app.use('/api/savings', require('../routes/savingsRoutes'));
app.use('/api/analytics', require('../routes/analyticsRoutes'));

const userId = '64a000000000000000000001';
const token = jwt.sign({ id: userId }, process.env.JWT_SECRET);

async function startServer(t) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  return `http://127.0.0.1:${server.address().port}`;
}

test('all finance routes reject requests without a valid session', async (t) => {
  const baseUrl = await startServer(t);
  const paths = [
    '/api/income',
    '/api/expenses',
    '/api/budgets',
    '/api/savings',
    '/api/analytics/summary',
  ];

  for (const path of paths) {
    const response = await fetch(`${baseUrl}${path}`);
    assert.equal(response.status, 401, `${path} should require authentication`);
  }
});

test('income reads and deletes are scoped to the signed-in user', async (t) => {
  const originalFind = Income.find;
  const originalFindOneAndDelete = Income.findOneAndDelete;
  let readFilter;
  let deleteFilter;

  Income.find = (filter) => {
    readFilter = filter;
    return { sort: async () => [] };
  };
  Income.findOneAndDelete = async (filter) => {
    deleteFilter = filter;
    return null;
  };
  t.after(() => {
    Income.find = originalFind;
    Income.findOneAndDelete = originalFindOneAndDelete;
  });

  const baseUrl = await startServer(t);
  const headers = { Authorization: `Bearer ${token}` };
  const readResponse = await fetch(`${baseUrl}/api/income`, { headers });
  assert.equal(readResponse.status, 200);
  assert.equal(String(readFilter.user), userId);

  const deleteResponse = await fetch(`${baseUrl}/api/income/64a000000000000000000002`, {
    method: 'DELETE',
    headers,
  });
  assert.equal(deleteResponse.status, 404);
  assert.equal(String(deleteFilter.user), userId);
});

test('income creation assigns the session owner and updates cannot cross owners', async (t) => {
  const originalSave = Income.prototype.save;
  const originalFindOneAndUpdate = Income.findOneAndUpdate;
  let createdOwner;
  let updateFilter;

  Income.prototype.save = async function save() {
    createdOwner = String(this.user);
    return this;
  };
  Income.findOneAndUpdate = async (filter) => {
    updateFilter = filter;
    return null;
  };
  t.after(() => {
    Income.prototype.save = originalSave;
    Income.findOneAndUpdate = originalFindOneAndUpdate;
  });

  const baseUrl = await startServer(t);
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
  const createResponse = await fetch(`${baseUrl}/api/income`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      source: 'Salary',
      amount: 100,
      user: '64a000000000000000000099',
    }),
  });
  assert.equal(createResponse.status, 201);
  assert.equal(createdOwner, userId);

  const updateResponse = await fetch(`${baseUrl}/api/income/64a000000000000000000002`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ amount: 500 }),
  });
  assert.equal(updateResponse.status, 404);
  assert.equal(String(updateFilter.user), userId);
});

test('email registration and sign-in normalize addresses and verify hashed passwords', async (t) => {
  const originalSave = User.prototype.save;
  const originalFindOne = User.findOne;
  const originalFindById = User.findById;
  let storedUser;

  User.prototype.save = async function save() {
    storedUser = this;
    return this;
  };
  User.findOne = async ({ email }) => {
    assert.equal(email, 'test@example.com');
    return storedUser;
  };
  User.findById = () => ({
    select: async () => ({ name: storedUser.name, email: storedUser.email }),
  });
  t.after(() => {
    User.prototype.save = originalSave;
    User.findOne = originalFindOne;
    User.findById = originalFindById;
  });

  const baseUrl = await startServer(t);
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: ' Test User ',
      email: ' TEST@EXAMPLE.COM ',
      password: 'a-secure-test-password',
      confirmPassword: 'a-secure-test-password',
    }),
  });
  assert.equal(registerResponse.status, 201);
  assert.equal(storedUser.name, 'Test User');
  assert.equal(storedUser.email, 'test@example.com');
  assert.notEqual(storedUser.password, 'a-secure-test-password');

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: ' TEST@EXAMPLE.COM ',
      password: 'a-secure-test-password',
    }),
  });
  assert.equal(loginResponse.status, 200);
  assert.ok((await loginResponse.json()).token);
});

test('forgot password reports missing email delivery configuration', async (t) => {
  const originalFindOne = User.findOne;
  const env = {
    GMAIL_USER: process.env.GMAIL_USER,
    GMAIL_PASSWORD: process.env.GMAIL_PASSWORD,
    FRONTEND_URL: process.env.FRONTEND_URL,
  };
  delete process.env.GMAIL_USER;
  delete process.env.GMAIL_PASSWORD;
  delete process.env.FRONTEND_URL;
  User.findOne = async () => ({ email: 'test@example.com' });
  t.after(() => {
    User.findOne = originalFindOne;
    for (const [key, value] of Object.entries(env)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  const baseUrl = await startServer(t);
  const response = await fetch(`${baseUrl}/api/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'test@example.com' }),
  });
  assert.equal(response.status, 503);
  assert.match((await response.json()).message, /not configured/i);
});
