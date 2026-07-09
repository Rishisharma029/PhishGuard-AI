import { createBrowserRouter, Navigate } from 'react-router-dom';
import React, { Suspense } from 'react';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { DashboardLayout } from '@/app/layouts/DashboardLayout';
import { AuthGuard, GuestGuard } from './guards';
import { Spinner } from '@/components/ui/Feedback';

// Lazy load pages for performance and code-splitting
const LandingPage = React.lazy(() => import('@/features/landing/LandingPage').then(module => ({ default: module.LandingPage })));
const LoginPage = React.lazy(() => import('@/features/auth/LoginPage').then(module => ({ default: module.LoginPage })));
const RegisterPage = React.lazy(() => import('@/features/auth/RegisterPage').then(module => ({ default: module.RegisterPage })));
const ForgotPasswordPage = React.lazy(() => import('@/features/auth/ForgotPasswordPage').then(module => ({ default: module.ForgotPasswordPage })));
const VerifyEmailPage = React.lazy(() => import('@/features/auth/VerifyEmailPage').then(module => ({ default: module.VerifyEmailPage })));
const UnauthorizedPage = React.lazy(() => import('@/features/auth/UnauthorizedPage').then(module => ({ default: module.UnauthorizedPage })));

const DashboardPage = React.lazy(() => import('@/features/dashboard/DashboardPage').then(module => ({ default: module.DashboardPage })));
const ScannerPage = React.lazy(() => import('@/features/scanner/ScannerPage').then(module => ({ default: module.ScannerPage })));
const AnalyticsPage = React.lazy(() => import('@/features/analytics/AnalyticsPage').then(module => ({ default: module.AnalyticsPage })));
const HistoryPage = React.lazy(() => import('@/features/history/HistoryPage').then(module => ({ default: module.HistoryPage })));
const ReportsPage = React.lazy(() => import('@/features/reports/ReportsPage').then(module => ({ default: module.ReportsPage })));
const SettingsPage = React.lazy(() => import('@/features/settings/SettingsPage').then(module => ({ default: module.SettingsPage })));
const AdminPage = React.lazy(() => import('@/features/admin/AdminPage').then(module => ({ default: module.AdminPage })));

const LoadingFallback = () => (
  <div className="min-h-screen bg-bg-base flex items-center justify-center">
    <Spinner size="lg" />
  </div>
);

export const router = createBrowserRouter([
  // Public Route
  {
    path: '/',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <LandingPage />
      </Suspense>
    ),
  },

  // Auth Guest Routes
  {
    element: (
      <GuestGuard>
        <AuthLayout />
      </GuestGuard>
    ),
    children: [
      {
        path: '/login',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <LoginPage />
          </Suspense>
        ),
      },
      {
        path: '/register',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <RegisterPage />
          </Suspense>
        ),
      },
      {
        path: '/forgot-password',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <ForgotPasswordPage />
          </Suspense>
        ),
      },
      {
        path: '/verify-email',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <VerifyEmailPage />
          </Suspense>
        ),
      },
    ],
  },

  // Protected Routes
  {
    element: (
      <AuthGuard>
        <DashboardLayout />
      </AuthGuard>
    ),
    children: [
      {
        path: '/dashboard',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <DashboardPage />
          </Suspense>
        ),
      },
      {
        path: '/scanner',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <ScannerPage />
          </Suspense>
        ),
      },
      {
        path: '/analytics',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <AnalyticsPage />
          </Suspense>
        ),
      },
      {
        path: '/history',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <HistoryPage />
          </Suspense>
        ),
      },
      {
        path: '/reports',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <ReportsPage />
          </Suspense>
        ),
      },
      {
        path: '/settings',
        element: (
          <Suspense fallback={<LoadingFallback />}>
            <SettingsPage />
          </Suspense>
        ),
      },
      {
        path: '/admin',
        element: (
          <AuthGuard allowedRoles={['admin']}>
            <Suspense fallback={<LoadingFallback />}>
              <AdminPage />
            </Suspense>
          </AuthGuard>
        ),
      },
    ],
  },

  // Unauthorized page
  {
    path: '/unauthorized',
    element: (
      <Suspense fallback={<LoadingFallback />}>
        <UnauthorizedPage />
      </Suspense>
    ),
  },

  // Fallbacks
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
