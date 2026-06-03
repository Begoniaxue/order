import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Store from './pages/Store';
import Tables from './pages/Tables';
import Categories from './pages/Categories';
import Dishes from './pages/Dishes';
import Orders from './pages/Orders';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token && token !== 'undefined' ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="store" element={<Store />} />
        <Route path="tables" element={<Tables />} />
        <Route path="categories" element={<Categories />} />
        <Route path="dishes" element={<Dishes />} />
        <Route path="orders" element={<Orders />} />
      </Route>
    </Routes>
  );
}

export default App;
