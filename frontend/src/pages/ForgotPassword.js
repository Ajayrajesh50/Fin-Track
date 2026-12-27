import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE_URL } from '../config';
import './Auth.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  const API_BASE = API_BASE_URL;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      if (!email) {
        setError('Please enter your email address');
        setLoading(false);
        return;
      }

      const response = await axios.post(`${API_BASE}/auth/forgot-password`, {
        email,
      });

      setMessage(response.data.message);
      setSubmitted(true);
      setEmail('');

      setTimeout(() => {
        navigate('/login');
      }, 5000);
    } catch (err) {
      if (err.response?.status === 503) {
        setError('Password reset email is not configured. Set GMAIL_USER, GMAIL_PASSWORD, and FRONTEND_URL in the backend hosting settings, then redeploy.');
      } else if (err.response?.status >= 500) {
        setError('The reset email could not be delivered. Check the Gmail App Password in the backend hosting settings and the backend logs.');
      } else {
        setError(err.response?.data?.message || 'Failed to send reset email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h1>Forgot Password?</h1>
          <p>Enter your email address and we'll send you a link to reset your password</p>
        </div>

        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        {!submitted ? (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email address</label>
              <div className="input-wrapper">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
                    stroke="#94a3b8"
                    strokeWidth="2"
                    fill="none"
                  />
                  <path d="M22 6l-10 7-10-7" stroke="#94a3b8" strokeWidth="2" />
                </svg>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="submit-button"
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        ) : (
          <div className="success-content">
            <svg
              width="64"
              height="64"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M22 11.08V12a10 10 0 11-5.93-9.14"
                stroke="#00b4a6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M22 4l-8.97 8.97"
                stroke="#00b4a6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p>Check your email for the password reset link</p>
            <small>Redirecting to login page...</small>
          </div>
        )}

        <div className="auth-footer">
          <p>
            Remember your password?{' '}
            <a href="/login" className="link">
              Sign in
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
