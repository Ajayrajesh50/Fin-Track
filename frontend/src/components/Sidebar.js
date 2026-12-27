import { NavLink } from "react-router-dom";
import { useState, useEffect } from "react";
import { useSettings } from "../context/SettingsContext";
import api from "../services/api";
import "./Sidebar.css";

export default function Sidebar() {
  const { formatCurrency } = useSettings();
  const [totalBalance, setTotalBalance] = useState(0);

  useEffect(() => {
    fetchBalance();

    // Listen for transaction updates
    const handleTransactionUpdate = () => {
      fetchBalance();
    };

    window.addEventListener('transactionUpdated', handleTransactionUpdate);

    return () => {
      window.removeEventListener('transactionUpdated', handleTransactionUpdate);
    };
  }, []);

  const fetchBalance = async () => {
    try {
      const [incomeRes, expensesRes] = await Promise.all([
        api.get("/income"),
        api.get("/expenses")
      ]);
      const totalIncome = incomeRes.data.reduce((sum, item) => sum + item.amount, 0);
      const totalExpenses = expensesRes.data.reduce((sum, item) => sum + item.amount, 0);
      const calculatedBalance = totalIncome - totalExpenses; // Same formula as Dashboard
      setTotalBalance(calculatedBalance);
    } catch (error) {
      console.error("Error fetching balance:", error);
    }
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo-icon">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="6" width="18" height="13" rx="2" stroke="white" strokeWidth="2" />
            <path d="M7 6V4" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <path d="M17 6V4" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <rect x="7" y="10" width="4" height="3" rx="1" fill="white" />
          </svg>
        </div>
        <h2 className="logo">FinTrack</h2>
      </div>

      <nav>
        <NavLink to="/" end title="Dashboard">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M3 9L12 2L21 9V20C21 20.5304 20.7893 21.0391 20.4142 21.4142C20.0391 21.7893 19.5304 22 19 22H5C4.46957 22 3.96086 21.7893 3.58579 21.4142C3.21071 21.0391 3 20.5304 3 20V9Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 22V12H15V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/transactions" title="Transactions">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 3V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Transactions</span>
        </NavLink>
        <NavLink to="/expenses" title="Expenses">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M17 7L7 17M7 17H15M7 17V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Expenses</span>
        </NavLink>
        <NavLink to="/savings" title="Savings Goals">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 6V12L16 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Savings Goals</span>
        </NavLink>
        <NavLink to="/income" title="Income">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M7 17L17 7M17 7H9M17 7V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Income</span>
        </NavLink>
        <NavLink to="/budget" title="Budget">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
            <path d="M12 2C14.5 4 16 7.5 16 12C16 16.5 14.5 20 12 22" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span>Budget</span>
        </NavLink>
        {/* Analytics removed - link intentionally omitted */}
        <NavLink to="/settings" title="Settings">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 1V3M12 21V23M4.22 4.22L5.64 5.64M18.36 18.36L19.78 19.78M1 12H3M21 12H23M4.22 19.78L5.64 18.36M18.36 5.64L19.78 4.22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Settings</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <div className="total-balance-card">
          <p className="balance-label">TOTAL BALANCE</p>
          <h3 className="balance-amount">{formatCurrency(totalBalance)}</h3>
        </div>
      </div>
    </aside>
  );
}
