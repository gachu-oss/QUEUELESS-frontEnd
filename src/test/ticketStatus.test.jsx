import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { vi, test, expect, beforeEach, afterEach } from 'vitest';
import TicketStatus from '../pages/TicketStatus';
import { getTicket, updateTicketStatus } from '../services/queueService';

vi.mock('../services/queueService');

const waiting = {
  id: 7,
  ticket_number: 'GC-007',
  service_id: 101,
  service_name: 'General Consultation',
  status: 'WAITING',
  position: 2,
  estimated_wait_minutes: 20,
  counter_id: null,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/tickets/7']}>
      <Routes>
        <Route path="/tickets/:ticketId" element={<TicketStatus />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => vi.resetAllMocks());
afterEach(() => vi.useRealTimers());

test('shows ticket number, position and estimated wait', async () => {
  getTicket.mockResolvedValue(waiting);
  renderPage();
  expect(await screen.findByText('GC-007')).toBeInTheDocument();
  expect(screen.getByText('#2')).toBeInTheDocument();
  expect(screen.getByText('20 mins')).toBeInTheDocument();
});

test('shows dashes and a service fallback when details are missing', async () => {
  getTicket.mockResolvedValue({
    ...waiting,
    service_name: undefined,
    status: 'SERVING',
    position: null,
    estimated_wait_minutes: null,
  });
  renderPage();
  expect(await screen.findByText('Service #101')).toBeInTheDocument();
  expect(screen.getAllByText('—')).toHaveLength(2);
});

test('tells the customer when their ticket is called', async () => {
  getTicket.mockResolvedValue({ ...waiting, status: 'CALLED', counter_id: 'counter-uuid-3', counter_name: 'Counter 3' });
  renderPage();
  expect(await screen.findByText(/It is your turn/)).toHaveTextContent('Counter 3');
});

test('cancelling a waiting ticket marks it cancelled', async () => {
  getTicket.mockResolvedValue(waiting);
  updateTicketStatus.mockResolvedValue({ ...waiting, status: 'CANCELLED' });
  renderPage();

  await userEvent.click(await screen.findByRole('button', { name: /cancel ticket/i }));

  await waitFor(() => expect(updateTicketStatus).toHaveBeenCalledWith(7, 'CANCELLED'));
  expect(await screen.findByText('CANCELLED')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /cancel ticket/i })).not.toBeInTheDocument();
});

test('shows an error when cancelling fails', async () => {
  getTicket.mockResolvedValue(waiting);
  updateTicketStatus.mockRejectedValue(new Error('server'));
  renderPage();

  await userEvent.click(await screen.findByRole('button', { name: /cancel ticket/i }));

  expect(await screen.findByText('Could not cancel ticket.')).toBeInTheDocument();
});

test('shows an error when the ticket cannot be loaded', async () => {
  getTicket.mockRejectedValue(new Error('network'));
  renderPage();
  expect(await screen.findByText('Failed to load ticket details.')).toBeInTheDocument();
});

test('keeps polling every 5 seconds while the ticket is waiting', async () => {
  vi.useFakeTimers();
  getTicket.mockResolvedValue(waiting);
  renderPage();

  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
  expect(getTicket).toHaveBeenCalledTimes(1);

  await act(async () => {
    await vi.advanceTimersByTimeAsync(5000);
  });
  expect(getTicket).toHaveBeenCalledTimes(2);
});

test('stops polling once the ticket is completed', async () => {
  vi.useFakeTimers();
  getTicket.mockResolvedValue({ ...waiting, status: 'COMPLETED' });
  renderPage();

  await act(async () => {
    await vi.advanceTimersByTimeAsync(0);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20000);
  });
  expect(getTicket).toHaveBeenCalledTimes(1);
});
