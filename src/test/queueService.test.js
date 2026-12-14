import {
  loginUser,
  getOrganisations,
  getServices,
  joinQueue,
  callNextTicket,
  updateTicketStatus,
} from '../services/queueService';

test('loginUser returns the right mock role based on email', async () => {
  const customer = await loginUser('customer@queueless.test', '1234');
  expect(customer.user.role).toBe('CUSTOMER');

  const staff = await loginUser('staff@queueless.test', '1234');
  expect(staff.user.role).toBe('STAFF');

  const admin = await loginUser('admin@queueless.test', '1234');
  expect(admin.user.role).toBe('ADMIN');
});

test('getOrganisations and getServices return sample data', async () => {
  const orgs = await getOrganisations();
  expect(orgs.length).toBeGreaterThan(0);

  const services = await getServices(1);
  expect(services.length).toBeGreaterThan(0);
});

test('joinQueue, callNextTicket, and updateTicketStatus update ticket status', async () => {
  const ticket = await joinQueue(101);
  expect(ticket.status).toBe('WAITING');

  const called = await callNextTicket(101);
  expect(called.status).toBe('CALLED');

  const completed = await updateTicketStatus(called.id, 'COMPLETED');
  expect(completed.status).toBe('COMPLETED');
});
