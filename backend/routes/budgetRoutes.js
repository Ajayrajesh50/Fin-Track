const express = require("express");
const Budget = require("../models/Budget");
const authMiddleware = require("../middleware/authMiddleware");
const router = express.Router();

router.use(authMiddleware);

router.get("/", async (req, res) => {
  const budgets = await Budget.find({ user: req.user.id });
  res.json(budgets);
});

router.post("/", async (req, res) => {
  const budget = new Budget({ ...req.body, user: req.user.id });
  await budget.save();
  res.status(201).json(budget);
});

router.delete("/:id", async (req, res) => {
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!budget) {
    return res.status(404).json({ message: "Budget not found" });
  }
  res.json({ message: "Budget removed" });
});

module.exports = router;
