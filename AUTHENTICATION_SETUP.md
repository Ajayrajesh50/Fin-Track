# Personal Finance Tracker - Authentication Setup Guide

## Complete Authentication System

The app supports email/password registration and sign-in, Google sign-in, password reset by email, and per-account protection for personal finance data. Phone-number sign-in is not enabled.

### Features Implemented

✅ **User Registration & Login**
- Email/Password registration with validation
- Secure password hashing with bcryptjs
- JWT-based authentication
- Real-time account details storage in MongoDB

✅ **Google OAuth Integration**
- One-click Google login and signup
- Automatic user creation for first-time Google users
- Avatar storage from Google profile

✅ **Password Management**
- Forgot password functionality
- Email-based password reset with token validation
- 1-hour expiring reset tokens for security

✅ **Protected Routes**
- Authentication-required pages redirect to login
- Session persistence across browser refreshes
- Finance API requests require a valid session
- Income, expenses, budgets, savings goals, and analytics are scoped to the signed-in user

✅ **Database Storage**
- User credentials stored securely in MongoDB
- Password reset tokens with expiration
- User profile data persistence

---

## Backend Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the backend folder (copy from `.env.example`):

Generate a strong JWT secret locally:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

```env
# Database
MONGO_URI=mongodb://localhost:27017/finance-tracker

# Use a cryptographically random secret of at least 32 characters
JWT_SECRET=<paste-generated-secret-here>

# Google OAuth
GOOGLE_CLIENT_ID=your_google_client_id_from_google_cloud

# Email Configuration (Gmail)
GMAIL_USER=your_gmail@gmail.com
GMAIL_PASSWORD=your_app_password_here

# Frontend URL (for password reset links)
FRONTEND_URL=http://localhost:3000

# Server Port
PORT=5000
```

### 3. Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Configure the OAuth consent screen for your app
4. Create OAuth 2.0 credentials (Web application)
5. Add Authorized JavaScript origins:
   - `http://localhost:3000` (development)
   - The HTTPS origin of your production frontend
6. Copy the **Client ID** to `.env` as `GOOGLE_CLIENT_ID`

### 4. Gmail App Password Setup

1. Enable 2-Factor Authentication on your Gmail account
2. Go to [Google Account Security](https://myaccount.google.com/security)
3. Navigate to "App passwords" section
4. Select "Mail" and "Windows Computer" (or your device)
5. Google will generate a 16-character password
6. Use this password in `.env` as `GMAIL_PASSWORD`

### 5. MongoDB Setup

Ensure MongoDB is running:

```bash
# On Windows (if MongoDB is installed)
mongod

# Or use MongoDB Atlas (cloud)
# Update MONGO_URI with your connection string
```

### 6. Start Backend Server

```bash
npm run dev
```

Server will run on `http://localhost:5000`

---

## Frontend Setup

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the frontend folder (copy from `.env.example`):

```env
# API Base URL
REACT_APP_API_BASE=http://localhost:5000/api

# Google OAuth Client ID (same as backend)
REACT_APP_GOOGLE_CLIENT_ID=your_google_client_id_from_google_cloud
```

### 3. Start Frontend Server

```bash
npm start
```

Application will open on `http://localhost:3000`

---

## Authentication Flow

### Registration
1. User enters name, email, password
2. Password validation (min 8 characters)
3. Password hashing with bcryptjs
4. User stored in MongoDB
5. JWT token generated and stored in localStorage
6. Redirect to Dashboard

### Login
1. User enters email and password
2. Credentials verified against MongoDB
3. JWT token generated
4. Token stored in localStorage
5. Token validated on every protected route
6. Redirect to Dashboard on success

### Google OAuth
1. User clicks "Continue with Google"
2. Google authentication popup
3. Token sent to backend
4. Backend verifies token with Google
5. User created or authenticated
6. JWT token generated
7. Redirect to Dashboard

### Forgot Password
1. User enters email
2. Reset token generated and stored in DB
3. Password reset link emailed to user
4. Link valid for 1 hour
5. User clicks link and enters new password
6. New password hashed and stored
7. Reset token cleared from DB

### Protected Routes
- All pages except Login, Signup, Forgot, Reset require authentication
- Missing token → redirect to login
- Invalid token → clear storage and redirect to login
- Token validated on app load
- A network outage does not delete the saved session

---

## API Endpoints

### Authentication Endpoints

#### Register
```
POST /api/auth/register
Body: { name, email, password, confirmPassword }
Response: { token, user }
```

#### Login
```
POST /api/auth/login
Body: { email, password }
Response: { token, user }
```

#### Google OAuth
```
POST /api/auth/google
Body: { token }
Response: { token, user }
```

#### Validate Token
```
GET /api/auth/validate
Headers: { Authorization: Bearer <token> }
Response: { user }
```

#### Forgot Password
```
POST /api/auth/forgot-password
Body: { email }
Response: { message }
```

#### Reset Password
```
POST /api/auth/reset-password
Body: { token, email, newPassword, confirmPassword }
Response: { message }
```

#### Verify Reset Token
```
POST /api/auth/verify-reset-token
Body: { token, email }
Response: { valid }
```

---

## File Structure

### Backend
```
backend/
├── models/
│   ├── User.js (with password reset fields)
│   ├── Expense.js
│   ├── Income.js
│   └── ...
├── routes/
│   ├── authRoutes.js (complete auth endpoints)
│   ├── expenseRoutes.js
│   └── ...
├── middleware/
│   └── authMiddleware.js (token verification)
├── config/
│   └── db.js
├── server.js
├── package.json
└── .env.example
```

### Frontend
```
frontend/
├── src/
│   ├── pages/
│   │   ├── Login.js (Google OAuth integrated)
│   │   ├── Signup.js (Google OAuth integrated)
│   │   ├── ForgotPassword.js
│   │   ├── ResetPassword.js
│   │   ├── Auth.css (beautiful UI)
│   │   ├── Dashboard.js
│   │   └── ...
│   ├── components/
│   │   ├── Header.js (with logout)
│   │   ├── Sidebar.js
│   │   └── ...
│   ├── services/
│   │   └── api.js
│   ├── App.js (with protected routes)
│   └── index.js
├── package.json
└── .env.example
```

---

## Security Best Practices Implemented

✅ Passwords hashed with bcryptjs (10 rounds)
✅ JWT tokens with 7-day expiration
✅ Reset tokens with 1-hour expiration
✅ Password validation (min 8 characters)
✅ Token validation on every protected route
✅ Finance records are owned by one account and requests are scoped to that owner
✅ CORS is restricted to the configured frontend origin
✅ Environment variables for sensitive data

Email/password accounts are not email-verified at registration; Google sign-in requires a verified Google email.

---

## Troubleshooting

### "Cannot find module 'google-auth-library'"
```bash
npm install google-auth-library
```

### "GMAIL_PASSWORD is not working"
- Make sure you're using an App Password, not your Gmail password
- Enable 2FA on Gmail account first
- Regenerate app password if needed

### "Google login not working"
- Verify GOOGLE_CLIENT_ID in both .env files
- Check Google Cloud Console for the frontend's authorized JavaScript origin
- Make sure frontend .env has correct URL

### "Token validation failing"
- Check JWT_SECRET matches between backend and app.js
- Ensure token is properly stored in localStorage
- Verify Authorization header format: "Bearer <token>"

### "MongoDB connection error"
- Ensure MongoDB is running
- Check MONGO_URI connection string
- Verify database name matches

---

## Testing the System

### 1. Test Registration
1. Go to `/signup`
2. Fill in name, email, password (min 8 chars)
3. Accept terms
4. Click "Create account"
5. Should redirect to Dashboard

### 2. Test Login
1. Go to `/login`
2. Enter email and password from registration
3. Click "Sign in"
4. Should redirect to Dashboard

### 3. Test Google Login
1. Go to `/login` or `/signup`
2. Click "Continue with Google" button
3. Sign in with Google account
4. Should redirect to Dashboard

### 4. Test Forgot Password
1. Go to `/forgot`
2. Enter registered email
3. Check email inbox for reset link
4. Click link and enter new password
5. Should redirect to login

### 5. Test Protected Routes
1. Log out from account menu
2. Try to access `/dashboard` or any protected route
3. Should redirect to `/login`

---

## Production Deployment

### Deployment order (Render backend + Vercel frontend)

1. Push the repository to a private GitHub repository and create a Vercel project with **Root Directory** `frontend`. Deploy once to obtain the frontend HTTPS origin; the first deployment may display the setup warning until its environment variables are set.
2. Create the Render Web Service using the included `render.yaml` Blueprint. Provide these values in Render's environment settings. Do not put production secrets in the repository:
   - `MONGO_URI`: MongoDB Atlas production connection string. Allow the Render service to connect in the Atlas network access settings.
   - `JWT_SECRET`: generate a new random value of at least 32 characters.
   - `FRONTEND_URL`: the exact HTTPS origin of the deployed frontend, such as `https://your-site.vercel.app` (no path).
   - `GOOGLE_CLIENT_ID`: OAuth web client ID.
   - `GMAIL_USER` and `GMAIL_PASSWORD`: sender address and Gmail App Password (not the Gmail account password).
   - `TRUST_PROXY=1` is set in the Blueprint for Render.
3. Wait for `/health` to report `200` and `database: "connected"`.

Production startup intentionally fails if required database, HTTPS origin, Google, or email settings are missing.

### Frontend settings and OAuth

1. Set build environment variables in Vercel:
   - `REACT_APP_API_BASE`: deployed backend URL ending in `/api`, for example `https://your-api.onrender.com/api`.
   - `REACT_APP_GOOGLE_CLIENT_ID`: the same OAuth web client ID configured on the backend.
2. Deploy or redeploy the frontend after setting these values. The included `vercel.json` rewrites browser routes to the React app entry point.
3. If you add a custom domain, update the backend `FRONTEND_URL` to that exact HTTPS origin and add it to Google Cloud's authorized JavaScript origins, then redeploy both projects.

### OAuth, reset email, and production checks

1. In Google Cloud Console, add the deployed frontend HTTPS origin to the OAuth web client's **Authorized JavaScript origins**. Confirm the consent screen is configured for the intended audience.
2. In MongoDB Atlas, use a dedicated database user with only the required database permissions and restrict network access to the hosting provider's outbound IPs where available. Avoid leaving broad network access enabled.
3. Verify on the deployed HTTPS website:
   - create an account, sign out, sign in, and confirm the account data remains isolated;
   - Google sign-in for an existing account and a new account;
   - request a password reset and complete the emailed reset link;
   - open dashboard and nested routes directly, including after a refresh;
   - test the site at mobile viewport sizes and from a real phone browser.

Frontend environment values are embedded into the built JavaScript; never put secrets in `REACT_APP_*` variables. Keep `JWT_SECRET`, Atlas credentials, and the Gmail App Password only in backend hosting secrets. The local `backend/.env` is for development and must not be uploaded or committed.

Existing finance documents created before user ownership was added are intentionally not exposed to any account. Back them up and assign them to the intended user before deployment if they need to be retained.

The backend dependency audit and frontend runtime dependency audit pass. The legacy Create React App 5 build/test toolchain still reports development-time dependency advisories; do not use `npm audit fix --force` because its suggested `react-scripts` replacement is invalid. Plan a supported build-tool migration before treating the build pipeline as high-assurance.

This repository is deployment-configured but not live until hosting accounts, production domains, and OAuth/email credentials are supplied. Do not advertise it for real financial data until the production checks above pass.

---

## Support & Documentation

For issues or questions:
- Check error messages in browser console
- Verify environment variables are correctly set
- Ensure all services (MongoDB, Gmail, Google API) are properly configured
- Check backend logs for detailed error information

---

## Next Steps

1. Set up your Google OAuth credentials
2. Configure Gmail app password
3. Set up MongoDB (local or MongoDB Atlas)
4. Install backend dependencies
5. Install frontend dependencies
6. Start both servers
7. Test the authentication flow

Your finance tracker is now ready with complete authentication! 🚀
