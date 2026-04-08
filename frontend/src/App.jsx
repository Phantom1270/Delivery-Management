import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Login from './pages/Login';
import Signup from './pages/Signup';
import { Layout } from './components/layout/Layout';

import DashboardOverview from './pages/DashboardOverview';
import CustomersView from './pages/CustomersView';
import ProductsView from './pages/ProductsView';
import InventoryView from './pages/InventoryView';
import OrdersView from './pages/OrdersView';
import ShipmentsView from './pages/ShipmentsView';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <ToastContainer position="top-right" autoClose={3000} />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            
            <Route path="/dashboard" element={<Layout />}>
              <Route index element={<DashboardOverview />} />
              <Route path="customers" element={<CustomersView />} />
              <Route path="products" element={<ProductsView />} />
              <Route path="inventory" element={<InventoryView />} />
              <Route path="orders" element={<OrdersView />} />
              <Route path="shipments" element={<ShipmentsView />} />
            </Route>

            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
