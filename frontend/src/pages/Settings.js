import React, { useState, useEffect } from "react";
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useSettings } from "../context/SettingsContext";
import { API_BASE_URL } from '../config';
import "./Settings.css";

const Settings = () => {
  const { settings, updateSetting } = useSettings();
  const navigate = useNavigate();
  const [showSaveNotification, setShowSaveNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('Settings saved successfully!');
  const API_BASE = API_BASE_URL;

  // Profile State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
    location: "Bangalore, India",
    occupation: "Software Engineer"
  });

  // Load user data from localStorage
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setProfileData({
      name: user.name || "",
      email: user.email || "",
      location: user.location || "Bangalore, India",
      occupation: user.occupation || "Software Engineer"
    });
  }, []);

  // Password State
  const [passwordData, setPasswordData] = useState({ current: "", new: "" });

  const handleProfileUpdate = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.put(`${API_BASE}/auth/update-profile`, {
        name: profileData.name,
        email: profileData.email,
        location: profileData.location,
        occupation: profileData.occupation
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update localStorage with new profile data
      localStorage.setItem('user', JSON.stringify(response.data.user));
      setIsEditingProfile(false);
      setNotificationMessage('Profile updated successfully!');
      showNotification();
      window.dispatchEvent(new Event('authChanged'));
    } catch (error) {
      setNotificationMessage(error.response?.data?.message || 'Error updating profile');
      showNotification();
      console.error('Profile update error:', error);
    }
  };

  const handlePasswordUpdate = async () => {
    if (!passwordData.current || !passwordData.new) {
      setNotificationMessage('Please enter both current and new password');
      showNotification();
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_BASE}/auth/change-password`, {
        currentPassword: passwordData.current,
        newPassword: passwordData.new
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setPasswordData({ current: "", new: "" });
      setNotificationMessage('Password changed successfully!');
      showNotification();
    } catch (error) {
      setNotificationMessage(error.response?.data?.message || 'Error changing password');
      showNotification();
      console.error('Password update error:', error);
    }
  };

  const handleCurrencyChange = (e) => {
    updateSetting('currency', e.target.value);
    setNotificationMessage('Currency updated!');
    showNotification();
  };

  const handleLanguageChange = (e) => {
    updateSetting('language', e.target.value);
    setNotificationMessage('Language updated!');
    showNotification();
  };

  const handleThemeToggle = () => {
    updateSetting('theme', settings.theme === 'light' ? 'dark' : 'light');
    setNotificationMessage('Theme updated!');
    showNotification();
  };
  const handleNotificationsToggle = () => {
    updateSetting('notifications', !settings.notifications);
    setNotificationMessage('Notifications preference updated!');
    showNotification();
  };

  const handle2FAToggle = () => {
    updateSetting('twoFactorAuth', !settings.twoFactorAuth);
    setNotificationMessage('Two-Factor Authentication updated!');
    showNotification();
  };

  const showNotification = () => {
    setShowSaveNotification(true);
    setTimeout(() => setShowSaveNotification(false), 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('authChanged'));
    navigate('/login');
  };

  return (
    <div className="page-container">
      {showSaveNotification && (
        <div className="save-notification">
          ✓ {notificationMessage}
        </div>
      )}

      <div className="page-header">
        <h2>Settings</h2>
        <p className="page-subtitle">Manage your account preferences</p>
      </div>

      {/* ================= PROFILE ================= */}
      <div className="card profile-card-professional">
        {!isEditingProfile ? (
          <div className="profile-header-center">
            <div className="profile-avatar-large">
              <span>{profileData.name.charAt(0)}</span>
            </div>
            <h3 className="profile-name">{profileData.name}</h3>
            <p className="profile-email">{profileData.email}</p>

            <div className="profile-badges" style={{ flexDirection: 'column', gap: '0.5rem', alignItems: 'center' }}>
              <span style={{ color: '#64748b', fontSize: '0.9rem' }}>📍 {profileData.location}</span>
              <span style={{ color: '#64748b', fontSize: '0.9rem' }}>💼 {profileData.occupation}</span>
            </div>

            <button
              className="primary-btn btn-outline"
              style={{ marginTop: '1.5rem', width: 'auto', padding: '0.75rem 2.5rem' }}
              onClick={() => setIsEditingProfile(true)}
            >
              Edit Profile
            </button>
          </div>
        ) : (
          <div className="profile-edit-form" style={{ width: '100%', maxWidth: '500px' }}>
            <h3 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Edit Profile</h3>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Full Name</label>
              <input
                type="text"
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Email</label>
              <input
                type="email"
                value={profileData.email}
                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Location</label>
              <input
                type="text"
                value={profileData.location}
                onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ marginBottom: '1.5rem' }}>
              <label>Occupation</label>
              <input
                type="text"
                value={profileData.occupation}
                onChange={(e) => setProfileData({ ...profileData, occupation: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button className="primary-btn" onClick={handleProfileUpdate}>Save Changes</button>
              <button
                className="primary-btn btn-outline"
                style={{ background: 'transparent' }}
                onClick={() => setIsEditingProfile(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ================= CHANGE PASSWORD ================= */}
      <div className="card">
        <h3 className="card-title">Change Password</h3>

        <div className="form-grid">
          <input
            type="password"
            placeholder="Current Password"
            value={passwordData.current}
            onChange={(e) => setPasswordData({ ...passwordData, current: e.target.value })}
          />
          <input
            type="password"
            placeholder="New Password"
            value={passwordData.new}
            onChange={(e) => setPasswordData({ ...passwordData, new: e.target.value })}
          />
        </div>

        <button className="primary-btn" onClick={handlePasswordUpdate}>Change Password</button>
      </div>

      {/* ================= SYSTEM SETTINGS ================= */}
      <div className="card">
        <h3 className="card-title">System Settings</h3>

        <div className="toggle-row">
          <div>
            <span className="toggle-label">Dark Mode</span>
            <p className="toggle-description">Enable dark theme across the application</p>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={settings.theme === 'dark'}
              onChange={handleThemeToggle}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>

        <div className="toggle-row">
          <div>
            <span className="toggle-label">Notifications</span>
            <p className="toggle-description">Receive alerts for transactions and budgets</p>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={settings.notifications}
              onChange={handleNotificationsToggle}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>

        <div className="toggle-row">
          <div>
            <span className="toggle-label">Two-Factor Authentication</span>
            <p className="toggle-description">Add an extra layer of security</p>
          </div>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={settings.twoFactorAuth}
              onChange={handle2FAToggle}
            />
            <span className="toggle-slider"></span>
          </label>
        </div>
      </div>

      {/* ================= LOGOUT ================= */}
      <div className="card logout-card">
        <button className="logout-btn" onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
};

export default Settings;
