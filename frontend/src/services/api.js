import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    "Content-Type": "application/json",
  },
});

// ---------- DASHBOARD ----------
export const getDashboard = () => api.get("/dashboard");
export const getDashboardCharts = (months = 6) =>
  api.get("/dashboard/charts", { params: { months } });

// ---------- FACTURAS ----------
export const getInvoices = (
  page = 1,
  perPage = 5,
  estado = null,
  supplierId = null,
) => {
  const params = { page, per_page: perPage };
  if (estado) params.estado = estado;
  if (supplierId) params.supplier_id = supplierId;
  return api.get("/invoices", { params });
};

export const getInvoiceDetail = (id) => api.get(`/invoice/${id}`);
export const getInvoiceDashboard = (id) => api.get(`/invoice/${id}/dashboard`);

// ---------- PROVEEDORES ----------
export const getSuppliers = () => api.get("/suppliers");
export const getSupplierDetail = (id) => api.get(`/supplier/${id}`);

// ---------- DASHBOARD COMBINADO ----------
export const getCombinedDashboard = () => api.get("/combined-dashboard");

// ---------- DASHBOARD VENTAS (CLIENTES) ----------
export const getSalesDashboard = () => api.get("/sales-dashboard");
export const getSalesDashboardCharts = (months = 6) =>
  api.get("/sales-dashboard/charts", { params: { months } });

// ---------- FACTURAS DE VENTA ----------
export const getSalesInvoices = (
  page = 1,
  perPage = 5,
  estado = null,
  customerId = null,
) => {
  const params = { page, per_page: perPage };
  if (estado) params.estado = estado;
  if (customerId) params.customer_id = customerId;
  return api.get("/sales-invoices", { params });
};

export const getSalesInvoiceDetail = (id) => api.get(`/sales-invoice/${id}`);
export const getSalesInvoiceDashboard = (id) =>
  api.get(`/sales-invoice/${id}/dashboard`);

// ---------- CLIENTES ----------
export const getCustomers = () => api.get("/customers");
export const getCustomerDetail = (id) => api.get(`/customer/${id}`);

// ---------- CHAT IA ----------
export const postChat = (question, invoiceId = null, salesInvoiceId = null) => {
  const payload = { question };
  if (invoiceId) payload.invoice_id = invoiceId;
  if (salesInvoiceId) payload.sales_invoice_id = salesInvoiceId;
  return api.post("/chat", payload);
};
