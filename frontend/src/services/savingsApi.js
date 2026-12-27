import api from "./api";

export const getGoals = () => api.get("/savings");
export const addGoal = (data) => api.post("/savings", data);
export const updateGoal = (id, data) => api.put(`/savings/${id}`, data);
export const deleteGoal = (id) => api.delete(`/savings/${id}`);

// Aliases for consistency
export const getSavingsGoals = getGoals;
export const addSavingsGoal = addGoal;
export const updateSavingsGoal = updateGoal;
export const deleteSavingsGoal = deleteGoal;
