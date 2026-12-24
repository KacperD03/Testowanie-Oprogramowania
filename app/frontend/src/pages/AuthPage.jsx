import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoginForm } from '../components/LoginForm';
import { RegisterForm } from '../components/RegisterForm';

export function AuthPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  if (user) {
    return <Navigate to="/" replace />;
  }

  const handleLogin = async (payload) => {
    setServerError('');
    setSubmitting(true);
    try {
      await login(payload);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Nie udało się zalogować.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (payload) => {
    setServerError('');
    setSubmitting(true);
    try {
      await register(payload);
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Nie udało się utworzyć konta.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1 className="auth-title" data-testid="auth-heading">
          Lista Zakupów
        </h1>
        <p className="auth-subtitle">
          Zaloguj się lub utwórz konto, aby zarządzać swoimi listami zakupów.
        </p>

        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`tab${mode === 'login' ? ' active' : ''}`}
            onClick={() => {
              setMode('login');
              setServerError('');
            }}
            data-testid="tab-login"
          >
            Logowanie
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`tab${mode === 'register' ? ' active' : ''}`}
            onClick={() => {
              setMode('register');
              setServerError('');
            }}
            data-testid="tab-register"
          >
            Rejestracja
          </button>
        </div>

        {mode === 'login' ? (
          <LoginForm onSubmit={handleLogin} submitting={submitting} serverError={serverError} />
        ) : (
          <RegisterForm
            onSubmit={handleRegister}
            submitting={submitting}
            serverError={serverError}
          />
        )}
      </div>
    </div>
  );
}
