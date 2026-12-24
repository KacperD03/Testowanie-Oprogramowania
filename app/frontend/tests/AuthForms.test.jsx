import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '../src/components/LoginForm';
import { RegisterForm } from '../src/components/RegisterForm';

describe('LoginForm', () => {
  test('validates email and empty password before calling onSubmit', async () => {
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByTestId('login-submit'));
    expect(screen.getByTestId('auth-error')).toHaveTextContent(/e-mail/i);
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.type(screen.getByTestId('login-email'), 'jan@example.com');
    await userEvent.click(screen.getByTestId('login-submit'));
    expect(screen.getByTestId('auth-error')).toHaveTextContent(/Hasło/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits valid login credentials', async () => {
    const onSubmit = jest.fn();
    render(<LoginForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByTestId('login-email'), 'jan@example.com');
    await userEvent.type(screen.getByTestId('login-password'), 'Haslo123!');
    await userEvent.click(screen.getByTestId('login-submit'));

    expect(onSubmit).toHaveBeenCalledWith({
      email: 'jan@example.com',
      password: 'Haslo123!',
    });
  });
});

describe('RegisterForm', () => {
  test('shows validation error for short password and mismatched passwords', async () => {
    const onSubmit = jest.fn();
    render(<RegisterForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByTestId('register-name'), 'Anna Nowak');
    await userEvent.type(screen.getByTestId('register-email'), 'anna@example.com');
    await userEvent.type(screen.getByTestId('register-password'), '12345');
    await userEvent.type(screen.getByTestId('register-confirm-password'), '12345');
    await userEvent.click(screen.getByTestId('register-submit'));
    expect(screen.getByTestId('auth-error')).toHaveTextContent(/6 znaków/);

    await userEvent.type(screen.getByTestId('register-password'), '6');
    await userEvent.click(screen.getByTestId('register-submit'));
    expect(screen.getByTestId('auth-error')).toHaveTextContent(/identyczne/);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('submits valid registration form', async () => {
    const onSubmit = jest.fn();
    render(<RegisterForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByTestId('register-name'), 'Kacper Drożdż');
    await userEvent.type(screen.getByTestId('register-email'), 'kacper@example.com');
    await userEvent.type(screen.getByTestId('register-password'), 'Haslo123!');
    await userEvent.type(screen.getByTestId('register-confirm-password'), 'Haslo123!');
    await userEvent.click(screen.getByTestId('register-submit'));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Kacper Drożdż',
      email: 'kacper@example.com',
      password: 'Haslo123!',
      confirmPassword: 'Haslo123!',
    });
  });
});
