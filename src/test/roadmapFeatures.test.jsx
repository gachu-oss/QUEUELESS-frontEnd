import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { describe, test, expect, vi, afterEach } from 'vitest';
import Input from '../components/Input';
import Navbar from '../components/Navbar';
import App from '../App';
import { AuthProvider, useAuth } from '../context/AuthContext';
import CustomerDashboard from '../pages/CustomerDashboard';
import MyTickets from '../pages/MyTickets';
import Organisations from '../pages/Organisations';
import OrganisationServices from '../pages/OrganisationServices';
import TicketStatus from '../pages/TicketStatus';
import StaffDashboard from '../pages/StaffDashboard';
import AdminDashboard from '../pages/AdminDashboard';
import Login from '../pages/Login';
import * as apiModule from '../services/api';
import * as queueService from '../services/queueService';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: 'visible',
  });
  window.history.pushState({}, '', '/');
});

describe('Input component & api helpers', () => {
  test('renders label, helper text, error alert, and disabled state', () => {
    const { rerender } = render(
      <Input id="demo" label="Username" helperText="Pick a short name" value="" onChange={() => {}} />
    );
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
    expect(screen.getByText('Pick a short name')).toBeInTheDocument();

    rerender(
      <Input id="demo" label="Username" error="Required" disabled value="" onChange={() => {}} />
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(screen.getByLabelText('Username')).toBeDisabled();
  });

  test('getGoogleClientId ignores blanks and placeholders', () => {
    expect(apiModule.getGoogleClientId({ VITE_GOOGLE_CLIENT_ID: '' })).toBe('');
    expect(apiModule.getGoogleClientId({ VITE_GOOGLE_CLIENT_ID: 'demo-client-id' })).toBe('');
    expect(
      apiModule.getGoogleClientId({
        VITE_GOOGLE_CLIENT_ID: 'your-google-oauth-client-id.apps.googleusercontent.com',
      })
    ).toBe('');
    expect(
      apiModule.getGoogleClientId({ VITE_GOOGLE_CLIENT_ID: '  real-id-123  ' })
    ).toBe('real-id-123');
  });
});

describe('AuthContext resilience & Navbar mobile menu', () => {
  test('recovers from corrupted localStorage and clears user on UNAUTHORIZED_EVENT', () => {
    localStorage.setItem('queueless_user', '{not-valid-json');

    function Consumer() {
      const { user, login } = useAuth();
      return (
        <div>
          <span>{user ? user.email : 'no-user'}</span>
          <button
            type="button"
            onClick={() => login({ id: 1, email: 'a@b.com', role: 'CUSTOMER' }, 'tok')}
          >
            Login
          </button>
        </div>
      );
    }

    render(
      <AuthProvider>
        <Consumer />
      </AuthProvider>
    );

    expect(screen.getByText('no-user')).toBeInTheDocument();
    expect(localStorage.getItem('queueless_user')).toBeNull();

    fireEvent.click(screen.getByText('Login'));
    expect(screen.getByText('a@b.com')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event(apiModule.UNAUTHORIZED_EVENT));
    });
    expect(screen.getByText('no-user')).toBeInTheDocument();
  });

  test('Navbar shows role links and closes mobile menu on link click and logout', () => {
    const onLogout = vi.fn();
    const { rerender } = render(
      <MemoryRouter>
        <Navbar user={{ full_name: 'Amina', role: 'CUSTOMER' }} onLogout={onLogout} />
      </MemoryRouter>
    );

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('My Tickets')).toBeInTheDocument();
    expect(screen.getByText(/Amina \(CUSTOMER\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    const mobileDashboardLinks = screen.getAllByText('Dashboard');
    fireEvent.click(mobileDashboardLinks[mobileDashboardLinks.length - 1]);
    expect(screen.getByRole('button', { name: /Open navigation menu/i })).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <Navbar user={{ full_name: 'Grace', role: 'ADMIN' }} onLogout={onLogout} />
      </MemoryRouter>
    );
    expect(screen.getByText('Staff Queue')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Open navigation menu/i }));
    const logoutButtons = screen.getAllByRole('button', { name: 'Logout' });
    fireEvent.click(logoutButtons[logoutButtons.length - 1]);
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: /Open navigation menu/i })).toBeInTheDocument();
  });
});

describe('Customer pages & routing', () => {
  test('CustomerDashboard renders active and past tickets', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 1, full_name: 'Amina', role: 'CUSTOMER' })
    );
    vi.spyOn(queueService, 'getMyTickets').mockResolvedValueOnce([
      {
        id: 50,
        ticket_number: 'GC-050',
        service_id: 101,
        service_name: 'General Consultation',
        status: 'WAITING',
        position: 1,
        estimated_wait_minutes: 0,
      },
      {
        id: 49,
        ticket_number: 'PH-049',
        service_id: 102,
        service_name: 'Pharmacy',
        status: 'COMPLETED',
      },
    ]);

    render(
      <AuthProvider>
        <MemoryRouter>
          <CustomerDashboard />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText(/Welcome, Amina/i)).toBeInTheDocument();
    expect(screen.getByText('GC-050')).toBeInTheDocument();
    expect(screen.getByText('PH-049')).toBeInTheDocument();
  });

  test('MyTickets filters tickets and cancels WAITING tickets inline', async () => {
    vi.spyOn(queueService, 'getMyTickets').mockResolvedValueOnce([
      {
        id: 60,
        ticket_number: 'GC-060',
        service_id: 101,
        service_name: 'Consultation',
        status: 'WAITING',
        position: 2,
        estimated_wait_minutes: 10,
      },
      {
        id: 61,
        ticket_number: 'PH-061',
        service_id: 102,
        service_name: 'Pharmacy',
        status: 'COMPLETED',
      },
    ]);
    vi.spyOn(queueService, 'updateTicketStatus').mockResolvedValueOnce({
      id: 60,
      status: 'CANCELLED',
    });

    render(
      <MemoryRouter>
        <MyTickets />
      </MemoryRouter>
    );

    expect(await screen.findByText('GC-060')).toBeInTheDocument();
    expect(screen.getByText('PH-061')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Past' }));
    expect(screen.queryByText('GC-060')).not.toBeInTheDocument();
    expect(screen.getByText('PH-061')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Active' }));
    expect(screen.getByText('GC-060')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(await screen.findByText(/No active tickets found\./i)).toBeInTheDocument();
  });

  test('App renders 404 page and redirects legacy /tickets/:id', async () => {
    window.history.pushState({}, '', '/nonexistent-route');
    const { unmount } = render(<App />);
    expect(screen.getByRole('heading', { name: /Page Not Found/i })).toBeInTheDocument();
    unmount();

    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 5, full_name: 'Test', role: 'CUSTOMER' })
    );
    window.history.pushState({}, '', '/tickets/1001');
    render(<App />);
    expect(await screen.findByText('GC-001')).toBeInTheDocument();
    expect(window.location.pathname).toBe('/customer/tickets/1001');
  });

  test('Logging out from a protected page redirects to the landing page', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 3, full_name: 'Grace', role: 'ADMIN', organisation_id: 1 })
    );
    localStorage.setItem('queueless_token', 'mock-admin-token');
    window.history.pushState({}, '', '/admin/dashboard');

    render(<App />);
    expect(await screen.findByRole('heading', { name: /Huduma Express Clinic/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    expect(await screen.findByRole('heading', { name: /Zero Waiting Rooms/i })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
    expect(localStorage.getItem('queueless_token')).toBeNull();
  });

  test('Organisations shows clean empty state when no search term is entered', async () => {
    vi.spyOn(queueService, 'getOrganisations').mockResolvedValueOnce([]);
    render(
      <MemoryRouter>
        <Organisations />
      </MemoryRouter>
    );
    expect(
      await screen.findByText(/No organisations are available yet\./i)
    ).toBeInTheDocument();
  });
});

describe('Security, polling, and workflow fixes', () => {
  test('OrganisationServices does not call staff getServiceQueue for customers', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 1, role: 'CUSTOMER' })
    );
    vi.spyOn(queueService, 'getOrganisations').mockResolvedValueOnce([
      { id: 1, name: 'Clinic A', is_active: true },
    ]);
    vi.spyOn(queueService, 'getServices').mockResolvedValueOnce([
      { id: 101, organisation_id: 1, name: 'Triage', prefix: 'TR', avg_service_minutes: 5, is_active: true },
      { id: 102, organisation_id: 1, name: 'Closed Dept', prefix: 'CD', avg_service_minutes: 5, is_active: false },
    ]);
    const queueSpy = vi.spyOn(queueService, 'getServiceQueue');

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/organisations/1']}>
          <Routes>
            <Route path="/organisations/:id" element={<OrganisationServices />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Triage')).toBeInTheDocument();
    expect(screen.queryByText('Closed Dept')).not.toBeInTheDocument();
    expect(queueSpy).not.toHaveBeenCalled();
  });

  test('Login shows no demo accounts and hides Google sign-in without a client ID', () => {
    vi.spyOn(apiModule, 'getGoogleClientId').mockReturnValue('');

    render(
      <AuthProvider>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.queryByText(/Demo Emails/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/queueless\.test/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/continue with google|sign in with google/i)).not.toBeInTheDocument();
  });

  test('TicketStatus hides Cancel for CALLED tickets and pauses polling when hidden', async () => {
    vi.useFakeTimers();
    const getTicketSpy = vi.spyOn(queueService, 'getTicket').mockResolvedValue({
      id: 9,
      ticket_number: 'GC-009',
      service_id: 101,
      status: 'CALLED',
      position: 1,
      estimated_wait_minutes: 0,
      counter_id: 2,
    });

    render(
      <MemoryRouter initialEntries={['/customer/tickets/9']}>
        <Routes>
          <Route path="/customer/tickets/:id" element={<TicketStatus />} />
        </Routes>
      </MemoryRouter>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText('GC-009')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cancel Ticket/i })).not.toBeInTheDocument();
    expect(screen.getByText(/approximate and may change/i)).toBeInTheDocument();
    expect(getTicketSpy).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15000);
    });
    expect(getTicketSpy).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(getTicketSpy).toHaveBeenCalledTimes(2);
  });

  test('StaffDashboard passes counterId to callNextTicket, omits Skip when SERVING, and handles no org', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 2, full_name: 'Brian', role: 'STAFF', organisation_id: null })
    );
    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter>
          <StaffDashboard />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/No Organisation Assigned/i)).toBeInTheDocument();
    unmount();

    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 2, full_name: 'Brian', role: 'STAFF', organisation_id: 1 })
    );
    vi.spyOn(queueService, 'getOrganisations').mockResolvedValue([
      { id: 1, name: 'Clinic' },
    ]);
    vi.spyOn(queueService, 'getServices').mockResolvedValue([
      { id: 101, organisation_id: 1, name: 'Triage', prefix: 'TR' },
    ]);
    vi.spyOn(queueService, 'getCounters').mockResolvedValue([
      { id: 7, organisation_id: 1, service_id: 101, name: 'Counter 7' },
    ]);
    vi.spyOn(queueService, 'getServiceQueue')
      .mockResolvedValueOnce([
        { id: 1, ticket_number: 'TR-001', service_id: 101, status: 'WAITING' },
        { id: 2, ticket_number: 'TR-000', service_id: 101, status: 'CANCELLED' },
      ])
      .mockResolvedValue([
        { id: 1, ticket_number: 'TR-001', service_id: 101, status: 'SERVING', counter_id: 7 },
      ]);
    const callNextSpy = vi.spyOn(queueService, 'callNextTicket').mockResolvedValueOnce({
      id: 1,
      ticket_number: 'TR-001',
      status: 'CALLED',
      counter_id: 7,
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/staff/queues/101']}>
          <Routes>
            <Route path="/staff/queues/:serviceId" element={<StaffDashboard />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('TR-001')).toBeInTheDocument();
    expect(screen.getByText('TR-000')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Call Next Ticket/i }));
    await waitFor(() => expect(callNextSpy).toHaveBeenCalledWith('101', '7'));

    expect(await screen.findByRole('button', { name: /Complete Service/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Skip Ticket/i })).not.toBeInTheDocument();
  });

  test('AdminDashboard creates organisation, toggles service active, removes staff, and shows analytics', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 3, full_name: 'Grace', role: 'ADMIN', organisation_id: null })
    );
    vi.spyOn(queueService, 'createOrganisation').mockResolvedValueOnce({
      id: 55,
      name: 'Kilimani Clinic',
      location: 'Nairobi',
      is_active: true,
    });
    vi.spyOn(queueService, 'getOrganisations').mockResolvedValue([
      { id: 55, name: 'Kilimani Clinic', location: 'Nairobi', is_active: true },
    ]);
    vi.spyOn(queueService, 'getAnalytics').mockResolvedValue({
      organisation_id: 55,
      total_tickets_today: 10,
      waiting_count: 2,
      serving_count: 1,
      completed_count: 6,
      skipped_count: 1,
      cancelled_count: 0,
      avg_wait_minutes: 8,
    });
    vi.spyOn(queueService, 'getServices').mockResolvedValue([
      { id: 200, organisation_id: 55, name: 'Lab', prefix: 'LB', avg_service_minutes: 10, is_active: true },
    ]);
    vi.spyOn(queueService, 'updateService').mockResolvedValueOnce({
      id: 200,
      is_active: false,
    });
    vi.spyOn(queueService, 'getCounters').mockResolvedValue([]);
    vi.spyOn(queueService, 'getStaffMembers').mockResolvedValue([
      { id: 9, full_name: 'Sam', email: 'sam@test.com', role: 'STAFF', organisation_id: 55 },
    ]);
    vi.spyOn(queueService, 'removeStaffMember').mockResolvedValueOnce({ ok: true });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin/dashboard" element={<AdminDashboard initialTab="overview" />} />
            <Route path="/admin/services" element={<AdminDashboard initialTab="services" />} />
            <Route path="/admin/counters" element={<AdminDashboard initialTab="counters" />} />
            <Route path="/admin/staff" element={<AdminDashboard initialTab="staff" />} />
            <Route path="/admin/analytics" element={<AdminDashboard initialTab="analytics" />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.change(screen.getByLabelText(/Organisation Name/i), {
      target: { value: 'Kilimani Clinic' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Organisation' }));
    expect(await screen.findByText(/Organisation "Kilimani Clinic" created\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Services' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    expect(await screen.findByText(/Service "Lab" deactivated\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Staff' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove' }));
    expect(await screen.findByText(/Staff member "Sam" removed\./i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Analytics' }));
    expect(await screen.findByText('60%')).toBeInTheDocument();
  });

  test('AdminDashboard handles null avg_wait_minutes, ORG_ADMIN highlight, called_count, and null counter service', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 3, full_name: 'Grace', role: 'ADMIN', organisation_id: 'org-1' })
    );
    vi.spyOn(queueService, 'getOrganisations').mockResolvedValue([
      { id: 'org-1', name: 'Clinic', is_active: true },
    ]);
    vi.spyOn(queueService, 'getAnalytics').mockResolvedValue({
      organisation_id: 'org-1',
      total_tickets_today: 4,
      waiting_count: 1,
      called_count: 2,
      serving_count: 0,
      completed_count: 1,
      skipped_count: 0,
      cancelled_count: 0,
      avg_wait_minutes: null,
    });
    vi.spyOn(queueService, 'getServices').mockResolvedValue([]);
    vi.spyOn(queueService, 'getCounters').mockResolvedValue([
      { id: 'c-1', organisation_id: 'org-1', service_id: null, name: 'General Desk', is_active: true },
    ]);
    vi.spyOn(queueService, 'getStaffMembers').mockResolvedValue([
      { id: 'm-1', full_name: 'Grace', email: 'grace@test.com', role: 'ORG_ADMIN', organisation_id: 'org-1' },
    ]);

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin/dashboard" element={<AdminDashboard initialTab="overview" />} />
            <Route path="/admin/analytics" element={<AdminDashboard initialTab="analytics" />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Any service')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('ORG_ADMIN')).toHaveClass('text-amber-700');

    fireEvent.click(screen.getByRole('tab', { name: 'Analytics' }));
    expect(await screen.findByText('Called')).toBeInTheDocument();
    expect(screen.getByText('2 (50%)')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText(/^\s*mins$/)).not.toBeInTheDocument();
  });

  test('Login surfaces err.userMessage on network/no-response failure', async () => {
    const networkErr = new Error('Network Error');
    networkErr.userMessage = 'Cannot reach the server. Check your connection or API URL.';
    vi.spyOn(queueService, 'loginUser').mockRejectedValueOnce(networkErr);

    render(
      <AuthProvider>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </AuthProvider>
    );

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: /Sign In/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cannot reach the server. Check your connection or API URL.'
    );
  });

  test('OrganisationServices disables Join Queue for staff/admin and StaffDashboard hides inactive services', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 2, role: 'STAFF', organisation_id: 1 })
    );
    vi.spyOn(queueService, 'getOrganisations').mockResolvedValue([
      { id: 1, name: 'Clinic', is_active: true },
    ]);
    vi.spyOn(queueService, 'getServices').mockResolvedValue([
      { id: 101, organisation_id: 1, name: 'Active Dept', prefix: 'AD', avg_service_minutes: 5, waiting_count: 1, is_active: true },
      { id: 102, organisation_id: 1, name: 'Paused Dept', prefix: 'PD', avg_service_minutes: 5, waiting_count: 0, is_active: false },
    ]);
    vi.spyOn(queueService, 'getCounters').mockResolvedValue([]);
    vi.spyOn(queueService, 'getServiceQueue').mockResolvedValue([]);

    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/organisations/1']}>
          <Routes>
            <Route path="/organisations/:id" element={<OrganisationServices />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByRole('button', { name: /Join Queue/i })).toBeDisabled();
    expect(screen.getByText(/Customers only/i)).toBeInTheDocument();
    unmount();

    render(
      <AuthProvider>
        <MemoryRouter>
          <StaffDashboard />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByRole('option', { name: /Active Dept/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Paused Dept/i })).not.toBeInTheDocument();
  });

  test('CustomerDashboard and MyTickets hide Est. wait when a ticket is CALLED with null wait', async () => {
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({ id: 1, full_name: 'Amina', role: 'CUSTOMER' })
    );
    vi.spyOn(queueService, 'getMyTickets').mockResolvedValue([
      {
        id: 70,
        ticket_number: 'GC-070',
        service_id: 101,
        service_name: 'Consultation',
        status: 'CALLED',
        position: 1,
        estimated_wait_minutes: null,
      },
    ]);

    const { unmount } = render(
      <AuthProvider>
        <MemoryRouter>
          <CustomerDashboard />
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('GC-070')).toBeInTheDocument();
    expect(screen.getByText('Position #1')).toBeInTheDocument();
    expect(screen.queryByText(/Est\. wait/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Under 1 min/i)).not.toBeInTheDocument();
    unmount();

    render(
      <MemoryRouter>
        <MyTickets />
      </MemoryRouter>
    );

    expect(await screen.findByText('GC-070')).toBeInTheDocument();
    expect(screen.getByText('Position #1')).toBeInTheDocument();
    expect(screen.queryByText(/Est\. wait/i)).not.toBeInTheDocument();
  });
});
