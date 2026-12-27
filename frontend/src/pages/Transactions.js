import { useState, useEffect } from "react";
import api from "../services/api";
import { useSettings } from "../context/SettingsContext";
import Header from "../components/Header";
import "./Transactions.css";

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("All Transactions");
  const [showAddModal, setShowAddModal] = useState(false);
  const [transactionType, setTransactionType] = useState("income");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
  const [userName, setUserName] = useState('User');
  const { formatCurrency } = useSettings();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserName(user.name || 'User');
  }, []);

  // Form states
  const [formData, setFormData] = useState({
    description: "",
    amount: "",
    category: "",
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [incomeRes, expensesRes] = await Promise.all([
        api.get("/income"),
        api.get("/expenses")
      ]);
      setIncome(incomeRes.data);
      setExpenses(expensesRes.data);

      // Combine and sort transactions
      const combined = [
        ...incomeRes.data.map(item => ({
          ...item,
          type: 'income',
          category: item.source || 'Income',
          description: item.source || 'Income'
        })),
        ...expensesRes.data.map(item => ({
          ...item,
          type: 'expense',
          description: item.description || item.title || item.category
        }))
      ].sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

      setTransactions(combined);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleAddTransaction = async () => {
    try {
      if (!formData.category || !formData.amount) {
        alert('Please fill in all required fields');
        return;
      }

      const endpoint = transactionType === "income" ? "/income" : "/expenses";
      const transactionDate = formData.date || new Date().toISOString().split('T')[0];

      const payload = transactionType === "income"
        ? {
          source: formData.category,
          amount: Number(formData.amount),
          date: transactionDate,
          description: formData.description || formData.category
        }
        : {
          category: formData.category,
          amount: Number(formData.amount),
          date: transactionDate,
          description: formData.description || formData.category
        };

      await api.post(endpoint, payload);

      // Refresh data
      await fetchData();

      // Notify other components (like Sidebar) that data has changed
      window.dispatchEvent(new Event('transactionUpdated'));

      setShowAddModal(false);
      setFormData({
        description: "",
        amount: "",
        category: "",
        date: new Date().toISOString().split('T')[0]
      });
    } catch (error) {
      console.error("Error adding transaction:", error);
      alert('Failed to add transaction. Please try again.');
    }
  };

  const handleDelete = async (id, type) => {
    try {
      const endpoint = type === "income" ? `/income/${id}` : `/expenses/${id}`;
      await api.delete(endpoint);
      await fetchData();

      // Notify other components that data has changed
      window.dispatchEvent(new Event('transactionUpdated'));
    } catch (error) {
      console.error("Error deleting transaction:", error);
    }
  };

  const filteredTransactions = transactions.filter(txn => {
    const matchesSearch = txn.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      txn.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterType === "All Transactions" ||
      (filterType === "Income" && txn.type === "income") ||
      (filterType === "Expenses" && txn.type === "expense");
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="transactions-container">
      {/* Header */}
      <Header userName={userName} />

      {/* Main Content */}
      <div className="transactions-main">
        <div className="transactions-title-row">
          <h2>Recent Transactions</h2>
          <button className="add-transaction-btn" onClick={() => setShowAddModal(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 5V19M5 12H19" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
            Add Transaction
          </button>
        </div>

        {/* Search and Filter Bar */}
        <div className="search-filter-bar">
          <div className="search-box">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="8" stroke="#94a3b8" strokeWidth="2" />
              <path d="M21 21L16.65 16.65" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              placeholder="Search transactions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-buttons">
            <button
              className={`filter-btn ${filterType === 'All Transactions' ? 'active' : ''}`}
              onClick={() => setFilterType('All Transactions')}
            >
              All
            </button>
            <button
              className={`filter-btn ${filterType === 'Income' ? 'active' : ''}`}
              onClick={() => setFilterType('Income')}
            >
              Income
            </button>
            <button
              className={`filter-btn ${filterType === 'Expenses' ? 'active' : ''}`}
              onClick={() => setFilterType('Expenses')}
            >
              Expenses
            </button>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="transactions-table">
          <div className="table-header">
            <div className="th">DATE</div>
            <div className="th">DESCRIPTION</div>
            <div className="th">CATEGORY</div>
            <div className="th">AMOUNT</div>
            <div className="th">ACTION</div>
          </div>

          <div className="table-body">
            {filteredTransactions.map((txn, index) => {
              // Safely format the date
              const formatDate = (dateValue) => {
                if (!dateValue) return new Date().toISOString().split('T')[0];
                try {
                  const date = new Date(dateValue);
                  if (isNaN(date.getTime())) return new Date().toISOString().split('T')[0];
                  return date.toISOString().split('T')[0];
                } catch (error) {
                  return new Date().toISOString().split('T')[0];
                }
              };

              return (
                <div key={index} className="table-row">
                  <div className="td date">{formatDate(txn.date)}</div>
                  <div className="td description">{txn.description || txn.category}</div>
                  <div className="td category">
                    <span className={`category-badge ${txn.type}`}>
                      {txn.category}
                    </span>
                  </div>
                  <div className={`td amount ${txn.type}`}>
                    {txn.type === 'income' ? '+' : '-'}{formatCurrency(txn.amount).replace(/-/g, '')}
                  </div>
                  <div className="td action">
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(txn._id, txn.type)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M3 6H5H21" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                        <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Transaction</h3>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>×</button>
            </div>

            {/* Transaction Type Tabs */}
            <div className="transaction-type-tabs">
              <button
                className={`tab-btn ${transactionType === 'income' ? 'active income' : ''}`}
                onClick={() => setTransactionType('income')}
              >
                Income
              </button>
              <button
                className={`tab-btn ${transactionType === 'expense' ? 'active expense' : ''}`}
                onClick={() => setTransactionType('expense')}
              >
                Expense
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label>Category</label>
                {transactionType === 'income' ? (
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="">Select Category</option>
                    <option value="Salary">Salary</option>
                    <option value="Freelance">Freelance</option>
                    <option value="Business">Business</option>
                    <option value="Investment">Investment</option>
                    <option value="Gift">Gift</option>
                    <option value="Other">Other</option>
                  </select>
                ) : (
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="">Select Category</option>
                    <option value="Food">Food</option>
                    <option value="Shopping">Shopping</option>
                    <option value="Transport">Transport</option>
                    <option value="Entertainment">Entertainment</option>
                    <option value="Utilities">Utilities</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Education">Education</option>
                    <option value="Rent">Rent</option>
                    <option value="Other">Other</option>
                  </select>
                )}
              </div>

              {/* Description shown for both income and expense to capture details */}
              <div className="form-group">
                <label>Description</label>
                <input
                  type="text"
                  placeholder={transactionType === 'income' ? 'e.g., Salary - Jan' : 'e.g., Grocery shopping'}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Amount</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>

              <button className="submit-btn" onClick={handleAddTransaction}>
                Add Transaction
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
