import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Header } from './components/Header';
import { ProtectedRoute } from './components/ProtectedRoute';
import { NotificationToast } from './components/NotificationToast';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ListDetailPage } from './pages/ListDetailPage';

function AppShell() {
  const { user, loading, notifications, unreadCount, logout, markAllRead, toast, dismissToast } =
    useAuth();

  return (
    <>
      {user && (
        <Header
          user={user}
          notifications={notifications}
          unreadCount={unreadCount}
          onLogout={logout}
          onMarkAllRead={markAllRead}
        />
      )}

      <Routes>
        <Route path="/login" element={<AuthPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute isAuthenticated={Boolean(user)} loading={loading}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lists/:id"
          element={
            <ProtectedRoute isAuthenticated={Boolean(user)} loading={loading}>
              <ListDetailPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <NotificationToast message={toast} onClose={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
