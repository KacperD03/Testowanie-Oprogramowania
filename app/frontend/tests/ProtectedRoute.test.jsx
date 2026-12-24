import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../src/components/ProtectedRoute';

describe('ProtectedRoute', () => {
  test('redirects unauthenticated user to /login', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute isAuthenticated={false}>
                <div>Tajna strona</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Ekran logowania</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Ekran logowania')).toBeInTheDocument();
    expect(screen.queryByText('Tajna strona')).not.toBeInTheDocument();
  });

  test('renders protected children when authenticated', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute isAuthenticated={true}>
                <div>Tajna strona</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Ekran logowania</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Tajna strona')).toBeInTheDocument();
  });
});
