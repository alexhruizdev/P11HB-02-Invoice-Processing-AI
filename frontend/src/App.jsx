import { Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import InvoiceDashboard from "./pages/InvoiceDashboard";
import CashflowDashboard from "./pages/CashflowDashboard";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/invoice/:id" element={<InvoiceDashboard tipo="AP" />} />
      <Route
        path="/sales-invoice/:id"
        element={<InvoiceDashboard tipo="AR" />}
      />
      <Route path="/cashflow" element={<CashflowDashboard />} />
    </Routes>
  );
}

export default App;
