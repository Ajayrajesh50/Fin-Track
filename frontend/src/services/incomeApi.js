import api from "./api";

export const getIncome = () => api.get("/income");
export const addIncome = (data) => api.post("/income", data);
export const deleteIncome = (id) => api.delete(`/income/${id}`);
