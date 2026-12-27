import { useEffect, useState } from "react";
import api from "../services/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import "./Expenses.css";

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [income, setIncome] = useState([]);
  const [trendDays, setTrendDays] = useState(30);

  useEffect(() => {
    const loadData = async () => {
      try {
        const expensesRes = await api.get("/expenses");
        const incomeRes = await api.get("/income");
        setExpenses(expensesRes.data);
        setIncome(incomeRes.data);

        // Notify other components that data has changed
        window.dispatchEvent(new Event('transactionUpdated'));
      } catch (err) {
        console.error("Failed to load data", err);
      }
    };

    loadData();
  }, []);

  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalIncome = income.reduce((s, i) => s + i.amount, 0);
  const balance = totalIncome - totalExpenses;

  // ---- DATA PREP FOR CATEGORY PIE CHART ----
  const categoryDataDict = {};
  expenses.forEach(e => {
    const cat = e.category || e.title || "Other";
    if (!categoryDataDict[cat]) categoryDataDict[cat] = 0;
    categoryDataDict[cat] += e.amount;
  });

  const categoryData = Object.keys(categoryDataDict).map(cat => ({
    name: cat,
    value: categoryDataDict[cat]
  })).sort((a, b) => b.value - a.value);

  const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#3b82f6', '#ec4899', '#6366f1'];

  // ---- DATA PREP FOR TREND CHART (Daily Expenses - Last N Days) ----
  const last30Days = [...Array(trendDays)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (trendDays - 1 - i));
    return d.toLocaleDateString('en-CA'); // YYYY-MM-DD
  });

  const dailyExpenses = {};
  last30Days.forEach(date => dailyExpenses[date] = 0);

  expenses.forEach(e => {
    const rawDate = e.date || e.createdAt;
    if (rawDate) {
      const dObj = new Date(rawDate);
      if (!isNaN(dObj.getTime())) {
        const dateStr = dObj.toLocaleDateString('en-CA');
        if (dailyExpenses[dateStr] !== undefined) {
          dailyExpenses[dateStr] += e.amount;
        }
      }
    }
  });

  const trendData = last30Days.map(date => {
    const [y, m, d] = date.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return {
      date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      expense: dailyExpenses[date]
    };
  });

  return (
    <div className="app-container expenses-container">
      <h1 className="page-title">Expenses</h1>
      <p className="page-subtitle">Detailed breakdown of your spending habits</p>

      {/* SUMMARY CARDS (Matched to Dashboard Style) */}
      <div className="summary-grid summary-grid-expenses">
        {/* Income Card */}
        <div className="summary-card">
          <div className="card-icon green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M7 17L17 7M17 7H9M17 7V15" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="card-content">
            <span className="card-label">Total Income</span>
            <h2 className="card-value">₹{totalIncome.toLocaleString()}</h2>
          </div>
        </div>

        {/* Expenses Card */}
        <div className="summary-card">
          <div className="card-icon red">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="4" width="16" height="16" rx="2" stroke="white" strokeWidth="2" />
              <line x1="8" y1="12" x2="16" y2="12" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="card-content">
            <span className="card-label">Total Expenses</span>
            <h2 className="card-value">₹{totalExpenses.toLocaleString()}</h2>
          </div>
        </div>

        {/* Net Balance Card */}
        <div className="summary-card">
          <div className="card-icon blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="6" width="18" height="13" rx="2" stroke="white" strokeWidth="2" />
              <path d="M7 6V4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M17 6V4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <rect x="7" y="10" width="4" height="3" rx="1" fill="white" />
            </svg>
          </div>
          <div className="card-content">
            <span className="card-label">Net Balance</span>
            <h2 className="card-value">₹{balance.toLocaleString()}</h2>
          </div>
        </div>
      </div>

      <div className="charts-main-grid">
        {/* TOTAL EXPENSES BY CATEGORY */}
        <div className="card">
          <div className="chart-header">
            <div className="chart-title">
              <h3>Total Expenses</h3>
              <div className="date-range-label">By Category</div>
            </div>
          </div>
          <div className="expense-chart-layout">
            <div className="chart-utils-left">
              <h4>Spending by Category</h4>
              <p className="chart-subtitle">{new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
              <div className="category-summary-list">
                {categoryData.slice(0, 5).map((cat, i) => (
                  <div key={i} className="mini-stat-row">
                    <span className="dot" style={{ background: COLORS[i % COLORS.length] }}></span>
                    <span className="name">{cat.name}</span>
                    <span className="amount-text" style={{ marginRight: '1rem', fontWeight: 500 }}>₹{cat.value.toLocaleString()}</span>
                    <span className="percent">{((cat.value / totalExpenses) * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="pie-chart-wrapper">
              <ResponsiveContainer width="100%" height={500}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={100}
                    outerRadius={180}
                    paddingAngle={0}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={true}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => `₹${value.toLocaleString()}`}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* DAILY SPENDING TREND */}
        <div className="card">
          <div className="chart-header">
            <div className="chart-title">
              <h3>Daily Spending Trend</h3>
              <div className="date-range-label">Last {trendDays} Days</div>
            </div>
            <div className="trend-range-buttons">
              <button
                className={trendDays === 7 ? 'active' : ''}
                onClick={() => setTrendDays(7)}
              >
                7D
              </button>
              <button
                className={trendDays === 14 ? 'active' : ''}
                onClick={() => setTrendDays(14)}
              >
                14D
              </button>
              <button
                className={trendDays === 30 ? 'active' : ''}
                onClick={() => setTrendDays(30)}
              >
                30D
              </button>
              <button
                className={trendDays === 60 ? 'active' : ''}
                onClick={() => setTrendDays(60)}
              >
                60D
              </button>
            </div>
          </div>
          <div className="trend-chart-wrapper">
            <ResponsiveContainer width="100%" height={500}>
              <LineChart
                data={trendData}
                margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
              >
                <defs>
                  <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#94a3b8"
                  style={{ fontSize: '12px' }}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis
                  stroke="#94a3b8"
                  style={{ fontSize: '12px' }}
                  tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value) => `₹${value.toLocaleString()}`}
                  labelStyle={{ color: '#1e293b' }}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: '20px' }}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  name="Daily Expense"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  fill="url(#expenseGradient)"
                  dot={false}
                  activeDot={{ r: 5, fill: '#8b5cf6' }}
                  animationDuration={800}
                  isAnimationActive={true}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
