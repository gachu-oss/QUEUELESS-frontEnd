import { render, screen, fireEvent, within } from '@testing-library/react';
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

test('renders overview analytics metrics and navigation tabs', async () => {
  renderAdminDashboard();

  expect(await screen.findByText(/Huduma Express Clinic/i)).toBeInTheDocument();
  expect(screen.getByText('Tickets Today')).toBeInTheDocument();
  expect(screen.getByText('24')).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /Overview/i })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /Services/i })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /Counters/i })).toBeInTheDocument();
  expect(screen.getByRole('tab', { name: /Staff/i })).toBeInTheDocument();
});

test('navigates between tabs using Overview quick-action links', async () => {
  renderAdminDashboard();

  await screen.findByText(/Huduma Express Clinic/i);

  fireEvent.click(screen.getByRole('button', { name: /Manage Services/i }));
  expect(screen.getByText(/Add New Service/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /Overview/i }));
  fireEvent.click(screen.getByRole('button', { name: /Manage Counters/i }));
  expect(screen.getByText(/Add Service Counter/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /Overview/i }));
  fireEvent.click(screen.getByRole('button', { name: /Manage Staff/i }));
  expect(screen.getByRole('heading', { name: /Add Staff Member/i })).toBeInTheDocument();
});

test('switches to Services tab and creates a new service', async () => {
  renderAdminDashboard();

  await screen.findByText(/Huduma Express Clinic/i);
  fireEvent.click(screen.getByRole('tab', { name: /Services/i }));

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

test('switches to Counters tab and creates a new counter', async () => {
  renderAdminDashboard();

  await screen.findByText(/Huduma Express Clinic/i);
  fireEvent.click(screen.getByRole('tab', { name: /Counters/i }));

  expect(screen.getByText('Counter 1')).toBeInTheDocument();
  expect(screen.getByText('Counter 2')).toBeInTheDocument();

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

test('switches to Staff tab and adds staff members with assigned and unassigned counters', async () => {
  renderAdminDashboard();

  await screen.findByText(/Huduma Express Clinic/i);
  fireEvent.click(screen.getByRole('tab', { name: /Staff/i }));

  expect(screen.getByText('Brian Ochieng')).toBeInTheDocument();
  expect(screen.getByText('Grace Muthoni')).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Full Name/i), {
    target: { value: 'David Kamau' },
  });
  fireEvent.change(screen.getByLabelText(/Email Address/i), {
    target: { value: 'david@queueless.test' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Add Staff Member/i }));

  expect(await screen.findByText(/Staff member "David Kamau" added/i)).toBeInTheDocument();
  expect(screen.getByText('David Kamau')).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText(/Full Name/i), {
    target: { value: 'Sarah Njeri' },
  });
  fireEvent.change(screen.getByLabelText(/Email Address/i), {
    target: { value: 'sarah@queueless.test' },
  });
  fireEvent.change(screen.getByLabelText(/^Role$/i), {
    target: { value: 'ADMIN' },
  });
  fireEvent.change(screen.getByLabelText(/Assigned Counter/i), {
    target: { value: '' },
  });
  fireEvent.click(screen.getByRole('button', { name: /Add Staff Member/i }));

  expect(await screen.findByText(/Staff member "Sarah Njeri" added/i)).toBeInTheDocument();
  expect(screen.getByText(/sarah@queueless.test · Unassigned/i)).toBeInTheDocument();
});

test('renders fallback titles and empty states when organisation has no configured items', async () => {
  localStorage.setItem(
    'queueless_user',
    JSON.stringify({
      id: 99,
      email: 'newadmin@queueless.test',
      role: 'ADMIN',
      organisation_id: 999,
    })
  );
  localStorage.setItem('queueless_token', 'mock-new-admin-token');

  render(
    <AuthProvider>
      <MemoryRouter>
        <AdminDashboard />
      </MemoryRouter>
    </AuthProvider>
  );

  expect(await screen.findByRole('heading', { name: /Admin Dashboard/i })).toBeInTheDocument();
  expect(screen.getByText(/Signed in as Organisation Admin/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /Services/i }));
  expect(screen.getByText(/No services configured yet\./i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /Counters/i }));
  expect(screen.getByText(/No counters configured yet\./i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /Staff/i }));
  expect(screen.getByText(/No staff members assigned yet\./i)).toBeInTheDocument();
});

test('turns a counter off and on, and only offers active counters for staff', async () => {
  renderAdminDashboard();

  await screen.findByText(/Huduma Express Clinic/i);
  fireEvent.click(screen.getByRole('tab', { name: /Counters/i }));

  fireEvent.click(screen.getByRole('button', { name: 'Turn off Counter 1' }));
  expect(await screen.findByText('Counter "Counter 1" turned off.')).toBeInTheDocument();
  expect(screen.getByText('Off')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('tab', { name: /Staff/i }));
  const options = within(screen.getByLabelText(/Assigned Counter/i))
    .getAllByRole('option')
    .map((option) => option.textContent);
  expect(options).toContain('Counter 2');
  expect(options).not.toContain('Counter 1');

  fireEvent.click(screen.getByRole('tab', { name: /Counters/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Turn on Counter 1' }));
  expect(await screen.findByText('Counter "Counter 1" turned on.')).toBeInTheDocument();
  expect(screen.queryByText('Off')).not.toBeInTheDocument();
});
