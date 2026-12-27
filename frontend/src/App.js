import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";
import { SettingsProvider } from "./context/SettingsContext";
import { API_BASE_URL, deploymentConfigError } from "./config";
import Sidebar from "./components/Sidebar";
import { useLocation } from 'react-router-dom';


import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import Expenses from "./pages/Expenses";
import Income from "./pages/Income";
import Budget from "./pages/Budget";
import SavingsGoals from "./pages/SavingsGoals";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Forgot from "./pages/ForgotPassword";
import Reset from "./pages/ResetPassword";
import Settings from "./pages/Settings";


import "./styles/main.css";

export default function App() {
  if (deploymentConfigError) {
    return (
      <main
        role="alert"
        style={{ maxWidth: '42rem', margin: '10vh auto', padding: '2rem', lineHeight: 1.5 }}
      >
        <h1>Deployment configuration required</h1>
        <p>{deploymentConfigError}</p>
      </main>
    );
  }

  return (
    <SettingsProvider>
      <BrowserRouter>
        <RouterContent />
      </BrowserRouter>
    </SettingsProvider>
  );
}

function RouterContent() {
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(localStorage.getItem('token')));
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setIsAuthenticated(false);
      setCheckingAuth(false);
      return;
    }

    axios.get(`${API_BASE_URL}/auth/validate`, {
      headers: { Authorization: `Bearer ${token}` },
    }).then((response) => {
      localStorage.setItem('user', JSON.stringify(response.data.user));
      setIsAuthenticated(true);
    }).catch((error) => {
      if (error.response?.status === 401 || error.response?.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setIsAuthenticated(false);
        return;
      }

      // Keep a saved session if the API is temporarily unavailable.
      setIsAuthenticated(Boolean(localStorage.getItem('token')));
    }).finally(() => {
      setCheckingAuth(false);
    });
  }, []);

  useEffect(() => {
    const onAuth = () => setIsAuthenticated(Boolean(localStorage.getItem('token')));
    window.addEventListener('authChanged', onAuth);
    window.addEventListener('storage', onAuth);
    return () => {
      window.removeEventListener('authChanged', onAuth);
      window.removeEventListener('storage', onAuth);
    };
  }, []);

  function RequireAuth({ children }) {
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    return children;
  }

  const hideSidebar = ['/login', '/signup', '/forgot', '/reset'].some(p => location.pathname.startsWith(p));

  if (checkingAuth) {
    // while verifying token, avoid redirecting - show nothing (or a loader)
    return <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh'}}>Checking authentication...</div>;
  }

  return (
    <>
      {!hideSidebar && isAuthenticated && <Sidebar />}

      <main className="main-content">
        <Routes>
          <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
          <Route path="/signup" element={isAuthenticated ? <Navigate to="/" replace /> : <Signup />} />
          <Route path="/forgot" element={isAuthenticated ? <Navigate to="/" replace /> : <Forgot />} />
          <Route path="/reset" element={isAuthenticated ? <Navigate to="/" replace /> : <Reset />} />

          <Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/transactions" element={<RequireAuth><Transactions /></RequireAuth>} />
          <Route path="/income" element={<RequireAuth><Income /></RequireAuth>} />
          <Route path="/expenses" element={<RequireAuth><Expenses /></RequireAuth>} />
          <Route path="/budget" element={<RequireAuth><Budget /></RequireAuth>} />
          <Route path="/savings" element={<RequireAuth><SavingsGoals /></RequireAuth>} />
          <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
        </Routes>
      </main>
    </>
  );
}
