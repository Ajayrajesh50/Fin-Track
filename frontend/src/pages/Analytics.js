// Analytics page removed — kept minimal stub to avoid accidental imports
export default function Analytics() {
  return null;
}
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js";
import { Pie, Bar } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend
);

export default function Analytics() {
  const pieData = {
    labels: ["Food", "Travel", "Rent", "Shopping"],
    datasets: [
      {
        data: [3000, 1500, 8000, 2000],
        backgroundColor: ["#6366f1", "#22c55e", "#f59e0b", "#ef4444"],
      },
    ],
  };

  const barData = {
    labels: ["Jan", "Feb", "Mar", "Apr"],
    datasets: [
      {
        label: "Income",
        data: [20000, 22000, 21000, 25000],
        backgroundColor: "#6366f1",
      },
      {
        label: "Expenses",
        data: [15000, 16000, 17000, 18000],
        backgroundColor: "#ef4444",
      },
    ],
  };

  return (
    <div className="page-container">
      <h2>Analytics</h2>

      <div className="card">
        <h3>Expense Breakdown</h3>
        <Pie data={pieData} />
      </div>

      <div className="card">
        <h3>Monthly Income vs Expense</h3>
        <Bar data={barData} />
      </div>
    </div>
  );
}
