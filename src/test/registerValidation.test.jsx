import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import Register from '../pages/Register';

function renderRegister() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<Register />} />
          <Route path="/admin/dashboard" element={<div>Admin Redirect Target</div>} />
          <Route path="/staff/dashboard" element={<div>Staff Redirect Target</div>} />
          <Route path="/organisations" element={<div>Organisations Redirect Target</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

afterEach(() => {
  localStorage.clear();
});

test('shows validation error when Password and Confirm Password do not match', () => {
  renderRegister();

  fireEvent.change(screen.getByLabelText(/Full Name/i), {
    target: { value: 'Kevin Otieno' },
  });
  fireEvent.change(screen.getByLabelText(/Email/i), {
    target: { value: 'kevin@queueless.test' },
  });
  fireEvent.change(screen.getByLabelText(/^Password$/i), {
    target: { value: 'secret123' },
  });
  fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
    target: { value: 'mismatch456' },
  });

  fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

  expect(screen.getByText(/Passwords do not match\./i)).toBeInTheDocument();
});

test('redirects ADMIN role registration to /admin/dashboard', async () => {
  renderRegister();

  fireEvent.change(screen.getByLabelText(/Full Name/i), {
    target: { value: 'Mercy Wambui' },
  });
  fireEvent.change(screen.getByLabelText(/Email/i), {
    target: { value: 'mercy@queueless.test' },
  });
  fireEvent.change(screen.getByLabelText(/Account Role/i), {
    target: { value: 'ADMIN' },
  });
  fireEvent.change(screen.getByLabelText(/^Password$/i), {
    target: { value: 'secret123' },
  });
  fireEvent.change(screen.getByLabelText(/Confirm Password/i), {
    target: { value: 'secret123' },
  });

  fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

  expect(await screen.findByText(/Admin Redirect Target/i)).toBeInTheDocument();
});
