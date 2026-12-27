import React, { useState, useEffect } from "react";
import { useSettings } from "../context/SettingsContext";
import { getSavingsGoals, addSavingsGoal, updateSavingsGoal, deleteSavingsGoal } from "../services/savingsApi";
import Header from "../components/Header";
import "./SavingsGoals.css";

export default function SavingsGoals() {
  const { formatCurrency } = useSettings();
  const [goals, setGoals] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [userName, setUserName] = useState('User');
  const [formData, setFormData] = useState({ title: "", category: "", targetAmount: "" });

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserName(user.name || 'User');
  }, []);

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    try {
      const res = await getSavingsGoals();
      setGoals(res.data);
    } catch (error) {
      console.error("Error loading goals:", error);
    }
  };

  const addGoal = async () => {
    if (!formData.title || !formData.targetAmount) return;

    try {
      await addSavingsGoal({
        title: formData.title,
        category: formData.category || "GENERAL",
        targetAmount: Number(formData.targetAmount),
        currentAmount: 0,
      });

      setFormData({ title: "", category: "", targetAmount: "" });
      setShowModal(false);
      await loadGoals();

      // Notify other components that data has changed
      window.dispatchEvent(new Event('transactionUpdated'));
    } catch (error) {
      console.error("Error adding goal:", error);
    }
  };

  const addAmount = async (id, amount) => {
    if (!amount || amount <= 0) return;

    try {
      const goal = goals.find((g) => g._id === id);
      if (!goal) return;

      const newAmount = Math.min(goal.currentAmount + amount, goal.targetAmount);
      await updateSavingsGoal(id, { currentAmount: newAmount });
      await loadGoals();

      // Notify other components that data has changed
      window.dispatchEvent(new Event('transactionUpdated'));
    } catch (error) {
      console.error("Error updating goal:", error);
    }
  };

  const deleteGoal = async (id) => {
    try {
      await deleteSavingsGoal(id);
      await loadGoals();

      // Notify other components that data has changed
      window.dispatchEvent(new Event('transactionUpdated'));
    } catch (error) {
      console.error("Error deleting goal:", error);
    }
  };

  return (
    <div className="savings-container">
      {/* Header */}
      <Header userName={userName} />

      {/* Main Content */}
      <div className="savings-main">
        <div className="savings-title-row">
          <div>
            <h2>Savings Goals</h2>
            <p>Plan for your future and track your progress</p>
          </div>
          <button className="new-goal-btn" onClick={() => setShowModal(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 5V19M5 12H19" stroke="white" strokeWidth="2" strokeLinecap="round" />
            </svg>
            New Savings Goal
          </button>
        </div>

        {/* Goals Grid */}
        <div className="goals-grid">
          {goals.map((goal) => {
            const percent = Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100);
            const remaining = goal.targetAmount - goal.currentAmount;

            return (
              <div className="goal-card" key={goal._id}>
                <div className="goal-header">
                  <span className="goal-category">{goal.category}</span>
                  <button className="delete-goal-btn" onClick={() => deleteGoal(goal._id)}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M3 6H5H21" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                      <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>

                <h3 className="goal-title">{goal.title}</h3>
                <p className="goal-target">Target: {formatCurrency(goal.targetAmount)}</p>

                <div className="goal-progress">
                  <div className="progress-info">
                    <span className="saved-amount">{formatCurrency(goal.currentAmount)}</span>
                    <span className="progress-percent">{percent}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${percent}%` }}></div>
                  </div>
                  <p className="remaining-text">Need {formatCurrency(remaining)} more</p>
                </div>

                <div className="quick-add-buttons">
                  <button onClick={() => addAmount(goal._id, 50)}>+50</button>
                  <button onClick={() => addAmount(goal._id, 100)}>+100</button>
                  <button className="custom-add" onClick={() => {
                    const amount = Number(prompt("Enter amount to add:"));
                    if (amount > 0) addAmount(goal._id, amount);
                  }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Goal Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>New Savings Goal</h3>
              <button className="close-btn" onClick={() => setShowModal(false)}>×</button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label>Goal Name</label>
                <input
                  type="text"
                  placeholder="e.g., Emergency Fund"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Category</label>
                <input
                  type="text"
                  placeholder="e.g., Vacation"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Target Amount</label>
                <input
                  type="number"
                  placeholder="0"
                  value={formData.targetAmount}
                  onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })}
                />
              </div>

              <button className="submit-btn" onClick={addGoal}>
                Create Goal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
