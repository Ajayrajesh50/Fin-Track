import { createContext, useContext, useState, useEffect } from 'react';

const SettingsContext = createContext();

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};

export const SettingsProvider = ({ children }) => {
  // Load settings from localStorage or use defaults
  const [settings, setSettings] = useState(() => {
    const saved = localStorage.getItem('appSettings');
    return saved ? JSON.parse(saved) : {
      currency: 'INR',
      currencySymbol: '₹',
      language: 'en',
      theme: 'light',
      notifications: true,
      twoFactorAuth: false,
    };
  });

  // Currency mappings
  const currencyMap = {
    INR: '₹',
    USD: '$',
    EUR: '€',
    GBP: '£',
    JPY: '¥',
  };

  // Save to localStorage whenever settings change
  useEffect(() => {
    localStorage.setItem('appSettings', JSON.stringify(settings));

    // Apply or remove dark theme class on root element
    if (settings.theme === 'dark') {
      document.documentElement.classList.add('dark-theme');
    } else {
      document.documentElement.classList.remove('dark-theme');
    }
  }, [settings]);

  const updateSetting = (key, value) => {
    setSettings(prev => {
      const newSettings = { ...prev, [key]: value };
      
      // Update currency symbol when currency changes
      if (key === 'currency') {
        newSettings.currencySymbol = currencyMap[value] || '₹';
      }
      
      return newSettings;
    });
  };

  const formatCurrency = (amount) => {
    if (!amount && amount !== 0) return `${settings.currencySymbol}0`;
    
    const formattedAmount = typeof amount === 'number' 
      ? amount.toLocaleString() 
      : parseFloat(amount).toLocaleString();
    
    return `${settings.currencySymbol}${formattedAmount}`;
  };

  const value = {
    settings,
    updateSetting,
    formatCurrency,
    currencySymbol: settings.currencySymbol,
  };

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};
