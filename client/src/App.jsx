import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Layout from './components/Layout.jsx';
import TicketFormModal from './components/TicketFormModal.jsx';

import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import TicketsPage from './pages/TicketsPage.jsx';
import TicketDetailPage from './pages/TicketDetailPage.jsx';
import AnalyticsPage from './pages/AnalyticsPage.jsx';
import UsersPage from './pages/UsersPage.jsx';

function ProtectedRoute({ children, allowedRoles = null }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        Loading ResolveX...
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AppShell() {
  const { user, loading } = useAuth();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const bumpRefresh = () => setRefreshKey((k) => k + 1);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        Initializing ResolveX...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/auth"
        element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />}
      />

      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <Layout onOpenCreateTicket={() => setCreateModalOpen(true)}>
              <Routes>
                <Route
                  path="dashboard"
                  element={
                    <DashboardPage
                      refreshKey={refreshKey}
                      onOpenCreateTicket={() => setCreateModalOpen(true)}
                    />
                  }
                />
                <Route
                  path="tickets"
                  element={
                    <TicketsPage
                      refreshKey={refreshKey}
                      onOpenCreateTicket={() => setCreateModalOpen(true)}
                      onTicketsChanged={bumpRefresh}
                    />
                  }
                />
                <Route
                  path="tickets/:id"
                  element={<TicketDetailPage onTicketsChanged={bumpRefresh} />}
                />
                <Route
                  path="analytics"
                  element={
                    <ProtectedRoute allowedRoles={['admin', 'technician']}>
                      <AnalyticsPage refreshKey={refreshKey} />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="users"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <UsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Layout>

            <TicketFormModal
              isOpen={createModalOpen}
              onClose={() => setCreateModalOpen(false)}
              onSaved={bumpRefresh}
            />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
