import { useState } from 'react';

export function LoginForm({ onSubmit, submitting = false, serverError = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Podaj poprawny adres e-mail.');
      return;
    }
    if (!password) {
      setLocalError('Hasło jest wymagane.');
      return;
    }
    await onSubmit({ email: trimmedEmail, password });
  };

  const error = localError || serverError;

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="login-form">
      {error && (
        <div className="alert alert-error" role="alert" data-testid="auth-error">
          {error}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="login-email">Adres e-mail</label>
        <input
          id="login-email"
          type="email"
          className="form-control"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jan@example.com"
          autoComplete="email"
          data-testid="login-email"
        />
      </div>

      <div className="form-group">
        <label htmlFor="login-password">Hasło</label>
        <input
          id="login-password"
          type="password"
          className="form-control"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Wpisz hasło"
          autoComplete="current-password"
          data-testid="login-password"
        />
      </div>

      <button
        type="submit"
        className="btn"
        style={{ width: '100%' }}
        disabled={submitting}
        data-testid="login-submit"
      >
        {submitting ? 'Logowanie...' : 'Zaloguj się'}
      </button>
    </form>
  );
}
