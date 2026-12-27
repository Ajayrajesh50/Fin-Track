import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Header.css";

export default function Header({ userName = "User" }) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [userEmail, setUserEmail] = useState("user@example.com");
  const userMenuRef = useRef(null);
  const notificationRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setUserEmail(user.email || "user@example.com");
  }, []);

  // Sample notifications
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: "Budget Alert",
      message: "Your Food budget is at 85%",
      time: "2 hours ago",
      unread: true
    },
    {
      id: 2,
      title: "Payment Received",
      message: "Income of ₹5,000 added successfully",
      time: "5 hours ago",
      unread: true
    },
    {
      id: 3,
      title: "Goal Achieved",
      message: "Congratulations! Emergency Fund completed",
      time: "1 day ago",
      unread: false
    }
  ]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    // Clear auth and navigate to login
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('authChanged'));
    navigate('/login');
  };

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, unread: false })));
  };


  const unreadCount = notifications.filter(n => n.unread).length;

  return (
    <div className="app-header">
      <div className="welcome-text">
        <h1>Hello, {userName}!</h1>
        <p>Welcome back to your finance overview.</p>
      </div>

      <div className="header-actions">
        {/* Notifications */}
        <div ref={notificationRef} style={{ position: 'relative' }}>
          <button
            className="icon-btn notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            title="Notifications"
            aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={showNotifications}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M10 21h4" />
              <circle cx="19" cy="5" r="2" fill="#fb923c" stroke="white" strokeWidth="1.5" />
            </svg>
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>

          {showNotifications && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <h4>Notifications</h4>
                <button className="mark-read-btn" onClick={markAllAsRead}>
                  Mark all as read
                </button>
              </div>

              {notifications.length > 0 ? (
                <div>
                  {notifications.map(notif => (
                    <div
                      key={notif.id}
                      className={`notification-item ${notif.unread ? 'unread' : ''}`}
                    >
                      <h5>{notif.title}</h5>
                      <p>{notif.message}</p>
                      <span className="notification-time">{notif.time}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-notifications">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                    <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" stroke="#cbd5e1" strokeWidth="2" />
                    <path d="M13.73 21a2 2 0 01-3.46 0" stroke="#cbd5e1" strokeWidth="2" />
                  </svg>
                  <p>No notifications</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Avatar with Dropdown */}
        <div ref={userMenuRef} style={{ position: 'relative' }}>
          <div
            className="user-avatar"
            onClick={() => setShowUserMenu(!showUserMenu)}
            title="Account"
          >
            {userName.charAt(0).toUpperCase()}
          </div>

          {showUserMenu && (
            <div className="user-menu">
              <div className="user-menu-header">
                <h4>{userName}</h4>
                <p>{userEmail}</p>
              </div>

              <button onClick={() => { navigate('/settings'); setShowUserMenu(false); }} className="user-menu-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M12 1v6m0 6v6M5.64 5.64l4.24 4.24m4.24 4.24l4.24 4.24m0-16.48l-4.24 4.24m-4.24 4.24l-4.24 4.24" stroke="currentColor" strokeWidth="2" />
                </svg>
                Settings
              </button>

              <button onClick={() => { navigate('/budget'); setShowUserMenu(false); }} className="user-menu-item">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M3 3h18v18H3V3z" stroke="currentColor" strokeWidth="2" />
                  <path d="M9 9h6v6H9V9z" stroke="currentColor" strokeWidth="2" />
                </svg>
                Budgets
              </button>

              <div className="user-menu-divider"></div>

              <button className="user-menu-item danger" onClick={handleLogout}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
