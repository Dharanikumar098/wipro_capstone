import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user, isAuthenticated } = useAuth();

  // Redirect authenticated users to their specific roles, otherwise redirect to login
  const dashboardPath = user?.role === 'ADMIN' ? '/admin' : user?.role === 'DELIVERY' ? '/delivery' : '/menu';

  return <Navigate to={isAuthenticated ? dashboardPath : '/login'} replace />;
};

export default Home;
