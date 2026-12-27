const express = require("express");
const Income = require("../models/Income");
const authMiddleware = require("../middleware/authMiddleware");
const router = express.Router();

router.use(authMiddleware);

/* GET ALL INCOME */
router.get("/", async (req, res) => {
  try {
    const incomes = await Income.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(incomes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ADD INCOME */
router.post("/", async (req, res) => {
  try {
    const income = new Income({ ...req.body, user: req.user.id });
    await income.save();
    res.status(201).json(income);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

/* UPDATE INCOME */
router.put("/:id", async (req, res) => {
  try {
    const income = await Income.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { ...req.body, user: req.user.id },
      { new: true, runValidators: true }
    );
    if (!income) {
      return res.status(404).json({ message: "Income not found" });
    }
    res.json(income);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

/* DELETE INCOME */
router.delete("/:id", async (req, res) => {
  const income = await Income.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!income) {
    return res.status(404).json({ message: "Income not found" });
  }
  res.json({ message: "Income deleted" });
});

module.exports = router;
