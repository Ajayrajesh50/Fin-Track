import { useEffect, useState } from "react";
import { getBudgets, addBudget, deleteBudget } from "../services/budgetApi";
import api from "../services/api";
import { useSettings } from "../context/SettingsContext";
import "./Budget.css";

export default function Budget() {
  const [budgets, setBudgets] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({ category: "", limit: "" });
  const { formatCurrency } = useSettings();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const budgetRes = await getBudgets();
      setBudgets(budgetRes.data);

      const expenseRes = await api.get("/expenses");
      setExpenses(expenseRes.data);
    } catch (error) {
      console.error("Error loading data:", error);
    }
  };

  const totalSpent = (cat) =>
    expenses
      .filter((e) => e.category === cat)
      .reduce((sum, e) => sum + e.amount, 0);

  const createBudget = async () => {
    if (!formData.category || !formData.limit) return;

    try {
      await addBudget({ category: formData.category, limit: Number(formData.limit) });
      setFormData({ category: "", limit: "" });
      setShowAddModal(false);
      loadData();
    } catch (error) {
      console.error("Error creating budget:", error);
    }
  };

  const removeBudget = async (id) => {
    try {
      await deleteBudget(id);
      loadData();
    } catch (error) {
      console.error("Error deleting budget:", error);
    }
  };

  const totalBudget = budgets.reduce((sum, b) => sum + b.limit, 0);
  const totalSpentAll = budgets.reduce((sum, b) => sum + totalSpent(b.category), 0);
  const remaining = totalBudget - totalSpentAll;
  const percentSpent = totalBudget ? ((totalSpentAll / totalBudget) * 100).toFixed(1) : 0;
  const percentRemaining = totalBudget ? ((remaining / totalBudget) * 100).toFixed(1) : 0;

  const getCategoryIcon = (category) => {
    const icons = {
      'Food': '🍔',
      'Shopping': '🛍️',
      'Transport': '🚗',
      'Entertainment': '🎬',
      'Utilities': '💡',
      'Healthcare': '🏥',
      'Education': '📚',
      'Rent': '🏠',
    };
    return icons[category] || '📁';
  };

  const getStatusBadge = (spent, limit) => {
    const percent = (spent / limit) * 100;
    if (percent > 100) return { text: 'Over Budget', class: 'over' };
    if (percent >= 85) return { text: 'Near Limit', class: 'near' };
    return { text: 'On Track', class: 'good' };
  };

  return (
    <div className="budget-container">
      {/* Header */}
      <div className="budget-header">
        <div>
          <h1>Budget Management</h1>
          <p>Set and track your spending limits</p>
        </div>
        <button className="add-budget-btn" onClick={() => setShowAddModal(true)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 5V19M5 12H19" stroke="white" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          Add Budget
        </button>
      </div>

      {/* Summary Cards */}
      <div className="budget-summary">
        <div className="summary-card">
          <h3>Total Budget</h3>
          <h2>{formatCurrency(totalBudget)}</h2>
          <p>This month</p>
        </div>
        <div className="summary-card spent">
          <h3>Total Spent</h3>
          <h2>{formatCurrency(totalSpentAll)}</h2>
          <p className="percent-badge danger">📉 {percentSpent}% of budget</p>
        </div>
        <div className="summary-card remaining">
          <h3>Remaining</h3>
          <h2>{formatCurrency(remaining)}</h2>
          <p className="percent-badge success">📈 {percentRemaining}% left</p>
        </div>
      </div>

      {/* Budget Categories */}
      <div className="budget-section">
        <h3 className="section-title">Budget Categories</h3>
        <p className="section-subtitle">Manage your spending limits by category</p>

        <div className="budget-list">
          {budgets.length > 0 ? (
            budgets.map((b) => {
              const spent = totalSpent(b.category);
              const percentUsed = ((spent / b.limit) * 100).toFixed(1);
              const status = getStatusBadge(spent, b.limit);

              return (
                <div className="budget-item" key={b._id}>
                  <div className="budget-item-header">
                    <div className="budget-title">
                      <span className="category-icon">{getCategoryIcon(b.category)}</span>
                      <div>
                        <h4>{b.category}</h4>
                        <p>{formatCurrency(spent)} of {formatCurrency(b.limit)}</p>
                      </div>
                    </div>
                    <div className="budget-actions">
                      <span className={`status-badge ${status.class}`}>{status.text}</span>
                      <button className="edit-btn">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="#64748b" strokeWidth="2" strokeLinecap="round"/>
                          <path d="M18.5 2.5C18.8978 2.10217 19.4374 1.87868 20 1.87868C20.5626 1.87868 21.1022 2.10217 21.5 2.5C21.8978 2.89782 22.1213 3.43739 22.1213 4C22.1213 4.56261 21.8978 5.10217 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z" stroke="#64748b" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      </button>
                      <button className="delete-btn" onClick={() => removeBudget(b._id)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                          <path d="M3 6H5H21" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
                          <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="progress-bar-container">
                    <div className="progress-bar">
                      <div 
                        className={`progress-fill ${percentUsed > 100 ? 'over' : percentUsed >= 85 ? 'warning' : 'normal'}`}
                        style={{ width: `${Math.min(percentUsed, 100)}%` }}
                      ></div>
                    </div>
                    <div className="progress-details">
                      <span className="progress-percent">{percentUsed}% used</span>
                      <span className={`remaining-amount ${spent > b.limit ? 'over' : 'good'}`}>
                        {spent > b.limit ? '-' : ''}{formatCurrency(Math.abs(b.limit - spent))} {spent > b.limit ? 'over' : 'remaining'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="no-budgets">
              <p>No budgets created yet. Click "Add Budget" to get started!</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Budget Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Budget</h3>
              <button className="close-btn" onClick={() => setShowAddModal(false)}>×</button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label>Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  <option value="">Select Category</option>
                  <option value="Food">🍔 Food & Dining</option>
                  <option value="Shopping">🛍️ Shopping</option>
                  <option value="Transport">🚗 Transport</option>
                  <option value="Entertainment">🎬 Entertainment</option>
                  <option value="Utilities">💡 Utilities</option>
                  <option value="Healthcare">🏥 Healthcare</option>
                  <option value="Education">📚 Education</option>
                  <option value="Rent">🏠 Rent</option>
                </select>
              </div>

              <div className="form-group">
                <label>Budget Limit</label>
                <input
                  type="number"
                  placeholder="Enter amount"
                  value={formData.limit}
                  onChange={(e) => setFormData({ ...formData, limit: e.target.value })}
                />
              </div>

              <button className="submit-btn" onClick={createBudget}>
                Create Budget
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}