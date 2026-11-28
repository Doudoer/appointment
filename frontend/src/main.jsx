import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { registerSW } from 'virtual:pwa-register'
import { clearAuth, isTokenExpired } from './lib/api'
import './index.css'

// Register PWA Service Worker
registerSW({ immediate: true })

import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import CreateDocument from './pages/CreateDocument.jsx'
import Inventory from './pages/Inventory.jsx'
import Clients from './pages/Clients.jsx'
import Dispatches from './pages/Dispatches.jsx'
import StockEntry from './pages/StockEntry.jsx'
import Settings from './pages/Settings.jsx'
import PayrollPersonnel from './pages/PayrollPersonnel.jsx'
import PayrollProduction from './pages/PayrollProduction.jsx'
import PayrollSummary from './pages/PayrollSummary.jsx'
import PayrollDashboard from './pages/PayrollDashboard.jsx'
import PayrollAdvances from './pages/PayrollAdvances.jsx'
import PayrollConfiguration from './pages/PayrollConfiguration.jsx'
import PayrollPeriods from './pages/PayrollPeriods.jsx'
import PayrollProducts from './pages/PayrollProducts.jsx'
import Layout from './components/Layout.jsx'


// Simple verification of Token in local storage
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token || isTokenExpired(token)) {
    clearAuth();
    return <Navigate to="/login" />;
  }
  return children;
}

const savedTheme = localStorage.getItem('app_theme');
if (savedTheme && savedTheme !== 'cyber') {
  document.documentElement.setAttribute('data-theme', savedTheme);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<PrivateRoute><Layout /></PrivateRoute>}>
          <Route index element={<Dashboard />} />
          <Route path="crear" element={<CreateDocument />} />
          <Route path="inventario" element={<Inventory />} />
          <Route path="carga-stock" element={<StockEntry />} />
          <Route path="clientes" element={<Clients />} />
          <Route path="despachos" element={<Dispatches />} />
          <Route path="configuracion" element={<Settings />} />
          <Route path="personal" element={<PayrollPersonnel />} />
          <Route path="produccion" element={<PayrollProduction />} />
          <Route path="nomina" element={<PayrollSummary />} />
          <Route path="payroll" element={<PayrollDashboard />} />
          <Route path="adelantos" element={<PayrollAdvances />} />
          <Route path="payroll-config" element={<PayrollConfiguration />} />
          <Route path="periodos" element={<PayrollPeriods />} />
          <Route path="nomina-productos" element={<PayrollProducts />} />
        </Route>

        {/* Redirect root to dashboard if logged in, else login */}
        <Route path="/" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
