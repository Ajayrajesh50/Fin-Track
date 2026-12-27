const express = require("express");
const mongoose = require("mongoose");
const Income = require("../models/Income");
const Expense = require("../models/Expense");
const authMiddleware = require("../middleware/authMiddleware");
const router = express.Router();

router.use(authMiddleware);

/**
 * Get account balance data for different timeframes
 * Query parameters: timeframe (day, week, month, year)
 */
router.get("/account-balance", async (req, res) => {
  try {
    const { timeframe = "month" } = req.query;
    const now = new Date();
    let startDate = new Date();

    // Set start date based on timeframe
    switch (timeframe.toLowerCase()) {
      case "day":
        startDate.setDate(now.getDate() - 1);
        break;
      case "week":
        startDate.setDate(now.getDate() - 7);
        break;
      case "month":
        startDate.setDate(now.getDate() - 30);
        break;
      case "year":
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Fetch income and expenses for the period
    const [incomeData, expenseData] = await Promise.all([
      Income.find({ user: req.user.id, date: { $gte: startDate, $lte: now } }).sort({ date: 1 }),
      Expense.find({ user: req.user.id, date: { $gte: startDate, $lte: now } }).sort({ date: 1 })
    ]);

    // Group data by date based on timeframe
    const balanceMap = {};
    let balance = 0;

    // Initialize dates based on timeframe
    const dateFormatMap = {
      day: (date) => date.toISOString().slice(0, 13) + ":00", // hourly
      week: (date) => date.toISOString().slice(0, 10), // daily
      month: (date) => date.toISOString().slice(0, 10), // daily
      year: (date) => {
        const d = new Date(date);
        const year = d.getFullYear();
        const week = Math.ceil((d - new Date(year, 0, 1)) / 86400000 / 7);
        return `Week ${week}`;
      }
    };

    const getKey = dateFormatMap[timeframe.toLowerCase()] || dateFormatMap.month;

    // Process income
    incomeData.forEach((item) => {
      const key = getKey(new Date(item.date || item.createdAt));
      if (!balanceMap[key]) {
        balanceMap[key] = { income: 0, expense: 0, date: new Date(item.date || item.createdAt) };
      }
      balanceMap[key].income += item.amount;
    });

    // Process expenses
    expenseData.forEach((item) => {
      const key = getKey(new Date(item.date || item.createdAt));
      if (!balanceMap[key]) {
        balanceMap[key] = { income: 0, expense: 0, date: new Date(item.date || item.createdAt) };
      }
      balanceMap[key].expense += item.amount;
    });

    // Calculate cumulative balance
    const sortedKeys = Object.keys(balanceMap).sort();
    const balanceData = sortedKeys.map((key) => {
      const data = balanceMap[key];
      balance += data.income - data.expense;
      return {
        period: timeframe.toLowerCase() === "year" ? key : key,
        income: data.income,
        expense: data.expense,
        balance: balance,
        date: data.date
      };
    });

    res.json({
      timeframe: timeframe.toLowerCase(),
      data: balanceData.length > 0 ? balanceData : [],
      summary: {
        totalIncome: incomeData.reduce((sum, item) => sum + item.amount, 0),
        totalExpense: expenseData.reduce((sum, item) => sum + item.amount, 0),
        netBalance: balance
      }
    });
  } catch (error) {
    res.status(500).json({ 
      message: "Error fetching account balance data",
      error: error.message 
    });
  }
});

/**
 * Get summary statistics
 */
router.get("/summary", async (req, res) => {
  try {
    const totalIncome = await Income.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);

    const totalExpense = await Expense.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);

    res.json({
      totalIncome: totalIncome[0]?.total || 0,
      totalExpense: totalExpense[0]?.total || 0,
      balance: (totalIncome[0]?.total || 0) - (totalExpense[0]?.total || 0)
    });
  } catch (error) {
    res.status(500).json({ 
      message: "Error fetching summary",
      error: error.message 
    });
  }
});

module.exports = router;
