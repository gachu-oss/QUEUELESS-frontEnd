import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import AdminDashboard from '../pages/AdminDashboard';

function renderAdminDashboard() {
  localStorage.setItem(
    'queueless_user',
    JSON.stringify({
      id: 3,
      name: 'Grace Muthoni',
      email: 'admin@queueless.test',
      role: 'ADMIN',
      organisation_id: 1,
    })
  );
  localStorage.setItem('queueless_token', 'mock-admin-token');

  return render(
    <AuthProvider>
      <MemoryRouter>
        <AdminDashboard />
      </MemoryRouter>
    </AuthProvider>
  );
}

afterEach(() => {
  localStorage.clear();
});

test('renders analytics metrics, active services, and counters', async () => {
  renderAdminDashboard();

  expect(await screen.findByText(/Huduma Express Clinic/i)).toBeInTheDocument();
  expect(screen.getByText('Tickets Today')).toBeInTheDocument();
  expect(screen.getByText('24')).toBeInTheDocument();
  expect(screen.getByText('Counter 1')).toBeInTheDocument();
  expect(screen.getByText('Counter 2')).toBeInTheDocument();
});

test('creates a new service and displays it in active services', async () => {
  renderAdminDashboard();

  expect(await screen.findByText(/Add New Service/i)).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Service Name/i), {
    target: { value: 'Dental Care' },
  });
  fireEvent.change(screen.getByLabelText(/Ticket Prefix/i), {
    target: { value: 'dc' },
  });
  fireEvent.change(screen.getByLabelText(/Avg\. Service Time/i), {
    target: { value: '15' },
  });

  fireEvent.click(screen.getByRole('button', { name: /Add Service/i }));

  expect(await screen.findByText(/Service "Dental Care" \(DC\) created/i)).toBeInTheDocument();
  expect(screen.getAllByText(/Dental Care/i).length).toBeGreaterThan(0);
});

test('creates a new counter assigned to a service', async () => {
  renderAdminDashboard();

  expect(await screen.findByText(/Add Service Counter/i)).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Counter Name/i), {
    target: { value: 'Counter 3' },
  });
  fireEvent.change(screen.getByLabelText(/Assigned Service/i), {
    target: { value: '102' },
  });

  fireEvent.click(screen.getByRole('button', { name: /Add Counter/i }));

  expect(await screen.findByText(/Counter "Counter 3" created/i)).toBeInTheDocument();
  expect(screen.getByText('Counter 3')).toBeInTheDocument();
});
