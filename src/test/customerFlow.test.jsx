import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Organisations from '../pages/Organisations';
import OrganisationServices from '../pages/OrganisationServices';
import TicketStatus from '../pages/TicketStatus';
import { AuthProvider } from '../context/AuthContext';

function renderCustomerRoutes(initialRoute = '/organisations') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/organisations" element={<Organisations />} />
          <Route path="/organisations/:orgId" element={<OrganisationServices />} />
          <Route path="/customer/tickets/:id" element={<TicketStatus />} />
          <Route path="/tickets/:ticketId" element={<TicketStatus />} />
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

test('lists organisations and filters by search input', async () => {
  renderCustomerRoutes('/organisations');

  expect(await screen.findByRole('heading', { name: /Organisations/i })).toBeInTheDocument();
  const viewButtons = await screen.findAllByRole('link', { name: /View Services/i });
  expect(viewButtons.length).toBeGreaterThan(0);

  const searchInput = screen.getByPlaceholderText(/Search by name or location/i);
  fireEvent.change(searchInput, { target: { value: 'zzzz-nonexistent' } });
  expect(screen.getByText(/No organisations match/i)).toBeInTheDocument();
});

test('navigates to organisation services, joins queue, and cancels ticket', async () => {
  // Joining needs a logged-in customer, as on the real backend
  localStorage.setItem(
    'queueless_user',
    JSON.stringify({ id: 1, full_name: 'Amina Wanjiku', role: 'CUSTOMER' })
  );
  renderCustomerRoutes('/organisations/1');

  const joinButtons = await screen.findAllByRole('button', { name: /Join Queue/i });
  expect(joinButtons.length).toBeGreaterThan(0);

  fireEvent.click(joinButtons[0]);

  expect(await screen.findByText(/Live Digital Ticket/i)).toBeInTheDocument();
  expect(screen.getByText('WAITING')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /Cancel Ticket/i }));

  await waitFor(() => {
    expect(screen.getByText('CANCELLED')).toBeInTheDocument();
  });
  localStorage.clear();
});

test('sends a logged-out visitor to login instead of joining', async () => {
  renderCustomerRoutes('/organisations/1');
  const joinButtons = await screen.findAllByRole('button', { name: /Join Queue/i });
  fireEvent.click(joinButtons[0]);
  expect(await screen.findByText('Login page')).toBeInTheDocument();
});

test('refreshes live ticket status on click', async () => {
  renderCustomerRoutes('/customer/tickets/1001');

  expect(await screen.findByText(/Live Digital Ticket/i)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: /Refresh Status/i }));

  expect(await screen.findByText(/Queue Position/i)).toBeInTheDocument();
});
