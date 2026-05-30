import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

// Import our modular components
import Login from './components/Login';
import DashboardLayout from './components/DashboardLayout';

const App = () => {
  return (
    // Wrap with ToastProvider (outermost) so toasts work on every screen including login
    <ToastProvider>
      <AuthProvider>
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            {/* Public Route: Login screen */}
            <Route path="/login" element={<Login isAdmin={false} />} />
            <Route path="/admin" element={<Login isAdmin={true} />} />
            
            {/* Protected dashboard — nested paths keep you on the same page after refresh */}
            <Route path="/dashboard/*" element={<DashboardLayout />} />
            
            {/* Catch-All Route: Any unrecognized URL redirects back to /login */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
