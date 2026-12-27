import api from "./api";

/**
 * Fetch account balance data for a specific timeframe
 * @param {string} timeframe - 'day', 'week', 'month', or 'year'
 * @returns {Promise} Balance data with periods and cumulative balance
 */
export const getAccountBalance = async (timeframe = "month") => {
  try {
    const response = await api.get("/analytics/account-balance", {
      params: { timeframe }
    });
    return response.data;
  } catch (error) {
    console.error(`Error fetching ${timeframe} account balance:`, error);
    throw error;
  }
};

/**
 * Fetch summary statistics
 * @returns {Promise} Summary with total income, expense, and balance
 */
export const getSummary = async () => {
  try {
    const response = await api.get("/analytics/summary");
    return response.data;
  } catch (error) {
    console.error("Error fetching summary:", error);
    throw error;
  }
};

/**
 * Transform balance data for chart display
 * @param {Array} data - Raw balance data from API
 * @returns {Array} Formatted data for chart
 */
export const formatBalanceChartData = (data) => {
  if (!data || !Array.isArray(data)) return [];
  
  return data.map((item) => ({
    period: item.period,
    balance: Math.round(item.balance * 100) / 100,
    income: Math.round(item.income * 100) / 100,
    expense: Math.round(item.expense * 100) / 100
  }));
};

/**
 * Get period label for display
 * @param {string} timeframe - The selected timeframe
 * @returns {string} Human-readable label
 */
export const getTimeframeLabel = (timeframe) => {
  const labels = {
    day: "Last 24 Hours",
    week: "Last 7 Days",
    month: "Last 30 Days",
    year: "Last 365 Days"
  };
  return labels[timeframe] || "Account Balance";
};

export default {
  getAccountBalance,
  getSummary,
  formatBalanceChartData,
  getTimeframeLabel
};
