import { useEffect, useState, useMemo } from "react";
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import api from "../services/api";
// We don't use the backend analytics API anymore to ensure "absolute" correctness based on loaded data
import { getTimeframeLabel } from "../services/analyticsApi";
import { useSettings } from "../context/SettingsContext";
import Header from "../components/Header";
import "./Dashboard.css";

export default function Dashboard() {
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [savingsGoals, setSavingsGoals] = useState([]);
  const [selectedRange, setSelectedRange] = useState('month');
  const [balanceData, setBalanceData] = useState([]);
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);
  const [userName, setUserName] = useState('User');

  const { formatCurrency } = useSettings();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserName(user.name || 'User');
  }, []);

  useEffect(() => {
    fetchData();
  }, []);

  // Recalculate balance chart whenever income/expenses or selectedRange changes
  useEffect(() => {
    if (income.length > 0 || expenses.length > 0) {
      calculateBalanceHistory();
    }
  }, [income, expenses, selectedRange]);

  const fetchData = async () => {
    try {
      setIsLoadingBalance(true);
      const [incomeRes, expensesRes, savingsRes] = await Promise.all([
        api.get("/income"),
        api.get("/expenses"),
        api.get("/savings")
      ]);

      // Ensure data is array
      const incomeData = Array.isArray(incomeRes.data) ? incomeRes.data : [];
      const expensesData = Array.isArray(expensesRes.data) ? expensesRes.data : [];
      const savingsData = Array.isArray(savingsRes.data) ? savingsRes.data : [];

      setIncome(incomeData);
      setExpenses(expensesData);
      setSavingsGoals(savingsData);

      // Notify other components that data has changed
      window.dispatchEvent(new Event('transactionUpdated'));
    } catch (error) {
      console.error("Error fetching transaction data:", error);
    } finally {
      setIsLoadingBalance(false);
    }
  };

  const calculateBalanceHistory = () => {
    // 1. Sort all transactions chronologically
    const allTransactions = [
      ...income.map(i => ({ ...i, type: 'income', rawDate: new Date(i.date || i.createdAt) })),
      ...expenses.map(e => ({ ...e, type: 'expense', rawDate: new Date(e.date || e.createdAt) }))
    ].sort((a, b) => a.rawDate - b.rawDate);

    // 2. Determine Start Date & Buckets based on Range
    const now = new Date();
    let buckets = []; // Array of { label: string, endDate: Date }
    let startDate = new Date();

    if (selectedRange === 'day') {
      // Last 24 hours - Bucket by Hour
      startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      for (let i = 0; i <= 24; i++) {
        const d = new Date(startDate.getTime() + i * 60 * 60 * 1000);
        buckets.push({
          label: d.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
          endDate: d
        });
      }
    } else if (selectedRange === 'week') {
      // Last 7 days - Bucket by Day
      startDate = new Date();
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);

      for (let i = 0; i < 7; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        d.setHours(23, 59, 59, 999); // End of that day
        buckets.push({
          label: d.toLocaleDateString('en-US', { weekday: 'short' }), // "Mon", "Tue"
          endDate: new Date(d)
        });
      }
    } else if (selectedRange === 'month') {
      // Last 30 days - Bucket by Day
      startDate = new Date();
      startDate.setDate(now.getDate() - 29);
      startDate.setHours(0, 0, 0, 0);

      for (let i = 0; i < 30; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        d.setHours(23, 59, 59, 999);
        buckets.push({
          label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), // "Jan 21"
          endDate: new Date(d)
        });
      }
    } else if (selectedRange === 'year') {
      // Last 12 months - Bucket by Month
      startDate = new Date();
      startDate.setFullYear(now.getFullYear() - 1);
      startDate.setMonth(startDate.getMonth() + 1);
      startDate.setDate(1);
      startDate.setHours(0, 0, 0, 0); // Start of first month in range

      for (let i = 0; i < 12; i++) {
        const d = new Date(startDate);
        d.setMonth(startDate.getMonth() + i + 1);
        d.setDate(0); // Go to last day of this month
        d.setHours(23, 59, 59, 999);

        buckets.push({
          label: d.toLocaleDateString('en-US', { month: 'short' }), // "Jan", "Feb"
          endDate: new Date(d)
        });
      }
    }

    // 3. Calculate Balance for each Bucket
    // We calculate the running cumulative balance up to each bucket's endDate.
    let currentBalance = 0;
    let transactionIndex = 0;
    const graphData = [];

    // Find starting balance before the very first bucket
    // (Optimization: We could calculate this once, but iterating efficient enough given N is small)

    // Process transactions
    buckets.forEach(bucket => {
      // Process all transactions that happened before or at this bucket's end date
      // but haven't been processed yet (since strict chronological order)
      while (
        transactionIndex < allTransactions.length &&
        allTransactions[transactionIndex].rawDate <= bucket.endDate
      ) {
        const t = allTransactions[transactionIndex];
        if (t.type === 'income') currentBalance += t.amount;
        else currentBalance -= t.amount;
        transactionIndex++;
      }

      // Push point. If multiple buckets end at same time (unlikely) or no tx, balance stays same.
      graphData.push({
        period: bucket.label,
        balance: currentBalance
      });
    });

    setBalanceData(graphData);
  };

  const totalIncome = income.reduce((s, i) => s + i.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  const netSavings = savingsGoals.reduce((sum, goal) => sum + (goal.currentAmount || 0), 0);
  const totalBalance = totalIncome - totalExpense;

  // Generate income vs expense data explicitly from state
  const incomeExpenseData = useMemo(() => {
    const data = {};
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // Initialize: Last 5 months + Current + Next 1 Month
    for (let i = 5; i >= -1; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}`; // unique key
      const label = monthNames[d.getMonth()];
      data[key] = { month: label, income: 0, expense: 0, order: d.getTime() };
    }

    [...income, ...expenses].forEach(t => {
      const d = new Date(t.date || t.createdAt);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (data[key]) {
        if (t.source) data[key].income += t.amount; // Income has 'source' props usually
        else data[key].expense += t.amount;
      }
    });

    return Object.values(data).sort((a, b) => a.order - b.order);
  }, [income, expenses]);

  const recentTransactions = [
    ...income.map(item => ({
      ...item,
      type: 'income',
      category: item.source || 'Income',
      description: item.source || 'Income'
    })),
    ...expenses.map(item => ({
      ...item,
      type: 'expense',
      description: item.description || item.title || item.category
    }))
  ]
    .sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));



  return (
    <div className="dashboard-container">
      {/* ===== HEADER ===== */}
      <Header userName={userName} />

      {/* ===== TOP CARDS ===== */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="card-icon blue">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="6" width="18" height="13" rx="2" stroke="white" strokeWidth="2" />
              <path d="M7 6V4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M17 6V4" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <rect x="7" y="10" width="4" height="3" rx="1" fill="white" />
            </svg>
          </div>
          <div className="card-content">
            <p className="card-label">Total Balance</p>
            <h2 className="card-value">{formatCurrency(totalBalance)}</h2>
            <span className="card-change positive">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M6 2L6 10M6 2L3 5M6 2L9 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Live
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="card-icon green">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M7 17L17 7M17 7H9M17 7V15" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="card-content">
            <p className="card-label">Income</p>
            <h2 className="card-value">{formatCurrency(totalIncome)}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="card-icon red">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="4" width="16" height="16" rx="2" stroke="white" strokeWidth="2" />
              <line x1="8" y1="12" x2="16" y2="12" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="card-content">
            <p className="card-label">Expenses</p>
            <h2 className="card-value">{formatCurrency(totalExpense)}</h2>
          </div>
        </div>

        <div className="stat-card">
          <div className="card-icon purple">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M20 7L20 17C20 18.1046 19.1046 19 18 19L6 19C4.89543 19 4 18.1046 4 17L4 7" stroke="white" strokeWidth="2" strokeLinecap="round" />
              <path d="M12 3L12 15M12 3L8 7M12 3L16 7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="card-content">
            <p className="card-label">Total Savings</p>
            <h2 className="card-value">{formatCurrency(netSavings)}</h2>
          </div>
        </div>
      </div>

      {/* ===== ACCOUNT BALANCE CHART ===== */}
      <div className="chart-card">
        <div className="chart-header">
          <div>
            <h3>Account Balance</h3>
            <p className="chart-subtitle">{getTimeframeLabel(selectedRange)}</p>
          </div>
          <div className="range-buttons">
            <button
              className={selectedRange === 'day' ? 'active' : ''}
              onClick={() => setSelectedRange('day')}
            >
              Day
            </button>
            <button
              className={selectedRange === 'week' ? 'active' : ''}
              onClick={() => setSelectedRange('week')}
            >
              Week
            </button>
            <button
              className={selectedRange === 'month' ? 'active' : ''}
              onClick={() => setSelectedRange('month')}
            >
              Month
            </button>
            <button
              className={selectedRange === 'year' ? 'active' : ''}
              onClick={() => setSelectedRange('year')}
            >
              Year
            </button>
          </div>
        </div>

        {/* Chart display */}
        <div style={{ width: '100%', height: '500px' }}>
          <ResponsiveContainer>
            <AreaChart data={balanceData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f766e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="period"
                stroke="#94a3b8"
                style={{ fontSize: '12px' }}
                minTickGap={30}
              />
              <YAxis
                stroke="#94a3b8"
                style={{ fontSize: '12px' }}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                }}
                formatter={(value) => [formatCurrency(value), 'Balance']}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="#0f766e"
                strokeWidth={3}
                fill="url(#colorBalance)"
                animationDuration={1000}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ===== BOTTOM SECTION: INCOME VS EXPENSES & RECENT TRANSACTIONS ===== */}
      <div className="bottom-section">
        {/* Income vs Expenses Bar Chart */}
        <div className="chart-card income-expense-chart">
          <div className="chart-header">
            <h3>Daily Spending Trend</h3>
            <p className="chart-subtitle">Monthly overview</p>
          </div>

          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={incomeExpenseData} barGap={8}>
              <defs>
                <linearGradient id="incomeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0.4} />
                </linearGradient>
                <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity={0.8} />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity={0.4} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
              <XAxis dataKey="month" stroke="#94a3b8" style={{ fontSize: '13px' }} />
              <YAxis stroke="#94a3b8" style={{ fontSize: '13px' }} />
              <Tooltip
                contentStyle={{
                  borderRadius: '8px',
                  border: 'none',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  backgroundColor: '#fff'
                }}
                formatter={(value) => formatCurrency(value)}
              />
              <Legend
                iconType="circle"
                wrapperStyle={{ paddingTop: '20px' }}
              />
              <Bar
                dataKey="income"
                name="Income"
                fill="url(#incomeGradient)"
                radius={[8, 8, 0, 0]}
                maxBarSize={50}
                animationDuration={800}
              />
              <Bar
                dataKey="expense"
                name="Expense"
                fill="url(#expenseGradient)"
                radius={[8, 8, 0, 0]}
                maxBarSize={50}
                animationDuration={800}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Transactions List */}
        <div className="chart-card recent-transactions">
          <div className="chart-header">
            <h3>Recent Transactions</h3>
            <p className="chart-subtitle">Latest activity</p>
          </div>

          <div className="transactions-wrapper">
            <div className="transactions-list">
              {recentTransactions.length > 0 ? (
                recentTransactions.map((transaction, index) => (
                  <div key={index} className="transaction-item">
                    <div className="transaction-left">
                      <div className={`transaction-icon ${transaction.type}`}>
                        {transaction.type === 'income' ? <span>↓</span> : <span>↑</span>}
                      </div>
                      <div className="transaction-details">
                        <h4>{transaction.category}</h4>
                        <p>{new Date(transaction.date || transaction.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className={`transaction-amount ${transaction.type}`}>
                      {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount).replace(/-/g, '')}
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-transactions">
                  <p>No recent transactions</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
