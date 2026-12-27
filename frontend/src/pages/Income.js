import { useEffect, useState } from "react";
import { getIncome, addIncome, deleteIncome } from "../services/incomeApi";
import Header from "../components/Header";
import { useSettings } from "../context/SettingsContext";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import "./Income.css";

export default function Income() {
  const [income, setIncome] = useState([]);
  const [source, setSource] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [userName, setUserName] = useState('User');
  const { formatCurrency } = useSettings();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserName(user.name || 'User');
  }, []);

  const loadIncome = async () => {
    const res = await getIncome();
    setIncome(res.data);
  };

  useEffect(() => {
    loadIncome();
  }, []);

  const submitIncome = async () => {
    if (!source || !amount) return;
    await addIncome({
      source,
      description: description || source,
      amount: Number(amount),
      date: date
    });
    setSource("");
    setDescription("");
    setAmount("");
    setDate(new Date().toISOString().split('T')[0]);
    setShowAddForm(false);
    await loadIncome();

    // Notify other components that data has changed
    window.dispatchEvent(new Event('transactionUpdated'));
  };

  const totalIncome = income.reduce((sum, i) => sum + i.amount, 0);

  // Monthly grouping (YYYY-MM) and source breakdown
  const monthlySummary = income.reduce((acc, item) => {
    const d = new Date(item.date || item.createdAt);
    if (isNaN(d.getTime())) return acc;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    acc[key] = (acc[key] || 0) + item.amount;
    return acc;
  }, {});

  // 12-Month Trend Data Preparation
  const last12Months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - (11 - i));
    return d.toISOString().slice(0, 7); // YYYY-MM
  });

  const monthlyList = last12Months.map(monthKey => {
    const [y, m] = monthKey.split('-');
    const dateObj = new Date(parseInt(y), parseInt(m) - 1);
    return {
      month: dateObj.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      fullKey: monthKey,
      total: monthlySummary[monthKey] || 0
    };
  });

  const sourceBreakdown = income.reduce((acc, item) => {
    const key = item.source || 'Other';
    acc[key] = (acc[key] || 0) + item.amount;
    return acc;
  }, {});

  const sourceList = Object.keys(sourceBreakdown).map(k => ({ source: k, amount: sourceBreakdown[k] })).sort((a, b) => b.amount - a.amount);

  // Colors for charts
  const COLORS = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#ec4899', '#6366f1'];

  return (
    <div className="app-container income-container">
      <Header userName={userName} />
      <h1 className="page-title">Income</h1>
      <p className="page-subtitle">Track and analyze your earnings</p>

      {/* SUMMARY CARDS */}
      <div className="summary-grid">
        <div className="summary-card">
          <div className="card-icon green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="card-content">
            <span className="label">Total Income</span>
            <h2 className="value">{formatCurrency(totalIncome)}</h2>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-icon blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="4" width="18" height="18" rx="2" stroke="white" strokeWidth="2" />
              <line x1="16" y1="2" x2="16" y2="6" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <line x1="8" y1="2" x2="8" y2="6" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <line x1="3" y1="10" x2="21" y2="10" stroke="white" strokeWidth="2" />
            </svg>
          </div>
          <div className="card-content">
            <span className="label">This Month</span>
            <h2 className="value">
              {formatCurrency(
                monthlyList.find(m => m.fullKey === new Date().toISOString().slice(0, 7))?.total || 0
              )}
            </h2>
          </div>
        </div>

        <div className="summary-card">
          <div className="card-icon purple">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="13 2 13 9 20 9" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="card-content">
            <span className="label">Transactions</span>
            <h2 className="value">{income.length}</h2>
          </div>
        </div>
      </div>

      {/* ADD INCOME BUTTON (Left Aligned) */}
      <div className="button-group left-align">
        <button
          className="btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? '✕ Cancel' : '+ Add Income'}
        </button>
      </div>

      {/* ADD INCOME FORM */}
      {showAddForm && (
        <div className="card form-card">
          <h3>Add New Income</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Source</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Salary"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Amount</label>
              <input
                type="number"
                className="form-input"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                className="form-input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className="form-group">
            <label>Description (Optional)</label>
            <input
              className="form-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button className="btn-success" onClick={submitIncome}>
            Save Income
          </button>
        </div>
      )}

      {/* CHARTS GRID */}
      <div className="charts-grid-income">
        {/* DONUT CHART - INCOME SOURCES */}
        <div className="card">
          <div className="chart-header">
            <h3>Income by Category</h3>
          </div>
          <div className="chart-wrapper">
            {sourceList.length > 0 ? (
              <ResponsiveContainer width="100%" height={500}>
                <PieChart>
                  <Pie
                    data={sourceList}
                    dataKey="amount"
                    nameKey="source"
                    cx="50%"
                    cy="50%"
                    innerRadius={100}
                    outerRadius={180}
                    paddingAngle={0}
                    label={({ source, percent }) => `${source} ${(percent * 100).toFixed(0)}%`}
                    labelLine={true}
                  >
                    {sourceList.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>

        {/* INCOME CATEGORY TABLE */}
        <div className="card">
          <div className="chart-header">
            <h3>Income Summary</h3>
            <span className="subtitle">Lifetime Earnings by Category</span>
          </div>
          <div className="table-container" style={{ padding: '1rem' }}>
            <table className="custom-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #f1f5f9', textAlign: 'left' }}>
                  <th style={{ padding: '1rem', color: '#64748b' }}>Category / Source</th>
                  <th style={{ padding: '1rem', color: '#64748b', textAlign: 'right' }}>Total Earned</th>
                  <th style={{ padding: '1rem', color: '#64748b', textAlign: 'right' }}>Share</th>
                </tr>
              </thead>
              <tbody>
                {sourceList.map((item, index) => (
                  <tr key={index} style={{ borderBottom: '1px solid #f8fafc' }}>
                    <td style={{ padding: '1rem', fontWeight: 500, display: 'flex', alignItems: 'center' }}>
                      <span style={{
                        display: 'inline-block',
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: COLORS[index % COLORS.length],
                        marginRight: '12px'
                      }}></span>
                      {item.source}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 600 }}>{formatCurrency(item.amount)}</td>
                    <td style={{ padding: '1rem', textAlign: 'right', color: '#64748b' }}>
                      {((item.amount / totalIncome) * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
