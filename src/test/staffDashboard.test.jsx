import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import StaffDashboard from '../pages/StaffDashboard';

function renderStaffDashboard() {
  localStorage.setItem(
    'queueless_user',
    JSON.stringify({
      id: 2,
      name: 'Brian Ochieng',
      email: 'staff@queueless.test',
      role: 'STAFF',
      organisation_id: 1,
    })
  );
  localStorage.setItem('queueless_token', 'mock-staff-token');

  return render(
    <AuthProvider>
      <MemoryRouter>
        <StaffDashboard />
      </MemoryRouter>
    </AuthProvider>
  );
}

afterEach(() => {
  localStorage.clear();
});

test('loads organisation services, counters, and waiting tickets, and switches service queue', async () => {
  renderStaffDashboard();

  expect(await screen.findByText(/Huduma Express Clinic/i)).toBeInTheDocument();
  expect(screen.getByText('GC-001')).toBeInTheDocument();
  expect(screen.getByText('GC-002')).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Assigned Counter/i), {
    target: { value: '2' },
  });
  expect(screen.getByText(/Current Ticket \(Counter 2\)/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Refresh Queue/i }));
  expect(await screen.findByText(/Waiting Queue/i)).toBeInTheDocument();

  const serviceSelect = screen.getByLabelText(/Service Queue/i);
  fireEvent.change(serviceSelect, { target: { value: '102' } });

  expect(
    await screen.findByText(/No waiting tickets for this service/i)
  ).toBeInTheDocument();
});

test('calls next ticket, starts serving, and completes service', async () => {
  renderStaffDashboard();

  expect(await screen.findByText('GC-001')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Call Next Ticket/i }));
  expect(await screen.findByText('CALLED')).toBeInTheDocument();

  const startBtn = screen.getByRole('button', { name: /Start Serving/i });
  await waitFor(() => expect(startBtn).not.toBeDisabled());
  fireEvent.click(startBtn);

  expect(await screen.findByText('SERVING')).toBeInTheDocument();

  const completeBtn = screen.getByRole('button', { name: /Complete Service/i });
  await waitFor(() => expect(completeBtn).not.toBeDisabled());
  fireEvent.click(completeBtn);

  await waitFor(() => {
    expect(screen.getByText('COMPLETED')).toBeInTheDocument();
  });
});

test('calls next ticket and marks it as skipped', async () => {
  renderStaffDashboard();

  expect(await screen.findByText('GC-002')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Call Next Ticket/i }));
  expect(await screen.findByText('CALLED')).toBeInTheDocument();

  const skipBtn = screen.getByRole('button', { name: /Skip Ticket/i });
  await waitFor(() => expect(skipBtn).not.toBeDisabled());
  fireEvent.click(skipBtn);

  await waitFor(() => {
    expect(screen.getByText('SKIPPED')).toBeInTheDocument();
  });
});
