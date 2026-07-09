import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/authStore';
import type { UserRole } from '@/features/auth/authStore';

interface AuthGuardProps {
  children: React.ReactElement;
  allowedRoles?: UserRole[];
}

export const AuthGuard: React.FC<AuthGuardProps> = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    // Redirect to login if user is not authenticated
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    // Redirect to dashboard or unauthorized page if user role lacks permissions
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

interface GuestGuardProps {
  children: React.ReactElement;
}

export const GuestGuard: React.FC<GuestGuardProps> = ({ children }) => {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    // Redirect authenticated users away from public auth pages to dashboard
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};
