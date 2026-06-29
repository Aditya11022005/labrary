import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Books from './pages/Books';
import Inventory from './pages/Inventory';
import Procurement from './pages/Procurement';
import Suppliers from './pages/Suppliers';
import Members from './pages/Members';
import Circulation from './pages/Circulation';
import Ledger from './pages/Ledger';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Sales from './pages/Sales';

const App = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />

      {/* Secure Layout Routes */}
      <Route element={<ProtectedRoute allowedRoles={['librarian', 'staff', 'member']} />}>
        <Route element={<Layout />}>
          {/* General Dashboard & catalogue */}
          <Route path="/" element={<Dashboard />} />
          <Route path="/books" element={<Books />} />
          <Route path="/circulation" element={<Circulation />} />
          <Route path="/ledger" element={<Ledger />} />
          <Route path="/sales" element={<Sales />} />

          {/* Librarian & Staff Only */}
          <Route element={<ProtectedRoute allowedRoles={['librarian', 'staff']} />}>
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/suppliers" element={<Suppliers />} />
            <Route path="/members" element={<Members />} />
            <Route path="/reports" element={<Reports />} />
          </Route>

          {/* Librarian Master Admin Only */}
          <Route element={<ProtectedRoute allowedRoles={['librarian']} />}>
            <Route path="/procurement" element={<Procurement />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
      </Route>

      {/* Fallback to Dashboard */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
