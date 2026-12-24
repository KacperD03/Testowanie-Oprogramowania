import { Navigate } from 'react-router-dom';

export function ProtectedRoute({ isAuthenticated, loading = false, children }) {
  if (loading) {
    return (
      <div className="container">
        <p className="muted">Ładowanie...</p>
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
