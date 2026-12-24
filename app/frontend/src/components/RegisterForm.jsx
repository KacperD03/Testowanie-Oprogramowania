import { useState } from 'react';

export function RegisterForm({ onSubmit, submitting = false, serverError = '' }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');

    if (name.trim().length < 2) {
      setLocalError('Imię lub nazwa użytkownika musi mieć co najmniej 2 znaki.');
      return;
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLocalError('Podaj poprawny adres e-mail.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Hasło musi mieć co najmniej 6 znaków.');
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Hasła nie są identyczne.');
      return;
    }

    await onSubmit({
      name: name.trim(),
      email: trimmedEmail,
      password,
      confirmPassword,
    });
  };

  const error = localError || serverError;

  return (
    <form onSubmit={handleSubmit} noValidate data-testid="register-form">
      {error && (
        <div className="alert alert-error" role="alert" data-testid="auth-error">
          {error}
        </div>
      )}

      <div className="form-group">
        <label htmlFor="register-name">Imię i nazwisko</label>
        <input
          id="register-name"
          type="text"
          className="form-control"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jan Kowalski"
          data-testid="register-name"
        />
      </div>

      <div className="form-group">
        <label htmlFor="register-email">Adres e-mail</label>
        <input
          id="register-email"
          type="email"
          className="form-control"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jan@example.com"
          autoComplete="email"
          data-testid="register-email"
        />
      </div>

      <div className="form-group">
        <label htmlFor="register-password">Hasło</label>
        <input
          id="register-password"
          type="password"
          className="form-control"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 6 znaków"
          autoComplete="new-password"
          data-testid="register-password"
        />
      </div>

      <div className="form-group">
        <label htmlFor="register-confirm-password">Powtórz hasło</label>
        <input
          id="register-confirm-password"
          type="password"
          className="form-control"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Powtórz hasło"
          autoComplete="new-password"
          data-testid="register-confirm-password"
        />
      </div>

      <button
        type="submit"
        className="btn"
        style={{ width: '100%' }}
        disabled={submitting}
        data-testid="register-submit"
      >
        {submitting ? 'Rejestracja...' : 'Zarejestruj się'}
      </button>
    </form>
  );
}
