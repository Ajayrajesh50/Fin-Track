const express = require("express");
const SavingsGoal = require("../models/SavingsGoal");
const authMiddleware = require("../middleware/authMiddleware");
const router = express.Router();

router.use(authMiddleware);

/* GET ALL GOALS */
router.get("/", async (req, res) => {
  const goals = await SavingsGoal.find({ user: req.user.id }).sort({ createdAt: -1 });
  res.json(goals);
});

/* CREATE GOAL */
router.post("/", async (req, res) => {
  const goal = new SavingsGoal({ ...req.body, user: req.user.id });
  await goal.save();
  res.status(201).json(goal);
});

/* UPDATE SAVED AMOUNT */
router.put("/:id", async (req, res) => {
  const goal = await SavingsGoal.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    { currentAmount: req.body.currentAmount },
    { new: true, runValidators: true }
  );
  if (!goal) {
    return res.status(404).json({ message: "Goal not found" });
  }
  res.json(goal);
});

/* DELETE GOAL */
router.delete("/:id", async (req, res) => {
  const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!goal) {
    return res.status(404).json({ message: "Goal not found" });
  }
  res.json({ message: "Goal deleted" });
});

module.exports = router;
