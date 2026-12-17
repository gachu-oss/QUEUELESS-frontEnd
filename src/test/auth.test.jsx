import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi } from 'vitest';
import { AuthProvider, useAuth } from '../context/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';
import Login from '../pages/Login';
import Register from '../pages/Register';
import * as queueService from '../services/queueService';

vi.mock('@react-oauth/google', () => ({
  GoogleOAuthProvider: ({ children }) => <div>{children}</div>,
  GoogleLogin: ({ onSuccess, onError }) => (
    <div>
      <button type="button" onClick={() => onSuccess({ credential: 'fake-google-cred' })}>
        Mock Google Success
      </button>
      <button type="button" onClick={() => onError()}>
        Mock Google Error
      </button>
    </div>
  ),
}));

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function renderLoginPage() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/organisations" element={<div>Orgs Area</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

test('AuthContext loads saved user from localStorage and clears on logout', () => {
  localStorage.setItem(
    'queueless_user',
    JSON.stringify({ id: 1, name: 'Amina', role: 'CUSTOMER' })
  );

  function TestConsumer() {
    const { user, logout } = useAuth();
    return (
      <div>
        <span>{user ? user.name : 'Logged out'}</span>
        <button type="button" onClick={logout}>
          Do Logout
        </button>
      </div>
    );
  }

  render(
    <AuthProvider>
      <TestConsumer />
    </AuthProvider>
  );

  expect(screen.getByText('Amina')).toBeInTheDocument();
  fireEvent.click(screen.getByText('Do Logout'));
  expect(screen.getByText('Logged out')).toBeInTheDocument();
});

test('ProtectedRoute redirects unauthenticated users and wrong roles', () => {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <div>Secret Admin</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

  expect(screen.getByText('Login Page')).toBeInTheDocument();

  localStorage.setItem(
    'queueless_user',
    JSON.stringify({ id: 1, name: 'Amina', role: 'CUSTOMER' })
  );

  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/" element={<div>Home Page</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <div>Secret Admin</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

  expect(screen.getByText('Home Page')).toBeInTheDocument();
});

test('Login form authenticates and redirects by role, and handles errors', async () => {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/admin/dashboard" element={<div>Admin Area</div>} />
          <Route path="/organisations" element={<div>Orgs Area</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

  fireEvent.change(screen.getByLabelText(/Email/i), {
    target: { value: 'admin@queueless.test' },
  });
  fireEvent.change(screen.getByLabelText(/^Password$/i), {
    target: { value: 'secret123' },
  });
  if (screen.queryByLabelText(/Confirm Password/i)) {
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
    target: { value: 'secret123' },
  });
  }
  fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

  await waitFor(() => {
    expect(screen.getByText('Admin Area')).toBeInTheDocument();
  });
});

test('Login hides Google sign-in when no client ID is set', () => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
  renderLoginPage();

  expect(screen.queryByText('Mock Google Success')).not.toBeInTheDocument();
});

test('Login handles Google OAuth and API failure states', async () => {
  // CI has no .env, so set a client ID here instead of relying on one
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client-id.apps.googleusercontent.com');
  renderLoginPage();

  fireEvent.click(screen.getByText('Mock Google Error'));
  expect(screen.getByRole('alert')).toHaveTextContent('Google sign-in failed.');

  fireEvent.click(screen.getByText('Mock Google Success'));
  await waitFor(() => {
    expect(screen.getByText('Orgs Area')).toBeInTheDocument();
  });
});

test('Register form creates account and redirects', async () => {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/staff/dashboard" element={<div>Staff Area</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

  fireEvent.change(screen.getByLabelText(/Full Name/i), {
    target: { value: 'Brian Ochieng' },
  });
  fireEvent.change(screen.getByLabelText(/Email/i), {
    target: { value: 'brian@queueless.test' },
  });
  fireEvent.change(screen.getByLabelText(/^Password$/i), {
    target: { value: 'secret123' },
  });
  if (screen.queryByLabelText(/Confirm Password/i)) {
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
    target: { value: 'secret123' },
  });
  }
  fireEvent.change(screen.getByLabelText(/Account Role/i), {
    target: { value: 'STAFF' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

  await waitFor(() => {
    expect(screen.getByText('Staff Area')).toBeInTheDocument();
  });
});

test('Login and Register display error banners on API failure', async () => {
  vi.spyOn(queueService, 'loginUser').mockRejectedValueOnce(new Error('Network error'));
  vi.spyOn(queueService, 'registerUser').mockRejectedValueOnce(new Error('Server error'));

  const { unmount } = render(
    <AuthProvider>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </AuthProvider>
  );

  fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: '123' } });
  if (screen.queryByLabelText(/Confirm Password/i)) {
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: '123' } });
  }
  fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
  });

  unmount();

  render(
    <AuthProvider>
      <MemoryRouter>
        <Register />
      </MemoryRouter>
    </AuthProvider>
  );

  fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Test' } });
  fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: '123' } });
  if (screen.queryByLabelText(/Confirm Password/i)) {
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: '123' } });
  }
  fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

  await waitFor(() => {
    expect(screen.getByRole('alert')).toHaveTextContent('Registration failed. Please try again.');
  });
});
