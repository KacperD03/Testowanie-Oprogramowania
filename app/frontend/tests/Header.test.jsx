import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Header } from '../src/components/Header';

describe('Header', () => {
  const user = { id: 1, name: 'Kacper Drożdż', email: 'kacper@example.com' };

  test('displays user email, unread badge, and handles logout click', async () => {
    const onLogout = jest.fn();
    const onMarkAllRead = jest.fn();

    render(
      <MemoryRouter>
        <Header
          user={user}
          unreadCount={2}
          notifications={[
            { id: 1, message: 'Anna kupiła Mleko', read: false, createdAt: '2026-12-24T12:00:00Z' },
          ]}
          onLogout={onLogout}
          onMarkAllRead={onMarkAllRead}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Lista Zakupów')).toBeInTheDocument();
    expect(screen.getByTestId('header-user-email')).toHaveTextContent('kacper@example.com');
    expect(screen.getByTestId('notifications-count')).toHaveTextContent('2');

    await userEvent.click(screen.getByTestId('notifications-toggle'));
    expect(onMarkAllRead).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Anna kupiła Mleko')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('logout-button'));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  test('hides actions when user is null', () => {
    render(
      <MemoryRouter>
        <Header user={null} />
      </MemoryRouter>
    );
    expect(screen.getByText('Lista Zakupów')).toBeInTheDocument();
    expect(screen.queryByTestId('logout-button')).not.toBeInTheDocument();
  });
});
