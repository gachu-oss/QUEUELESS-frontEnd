import {
  loginUser,
  registerUser,
  googleLoginUser,
  getOrganisations,
  getServices,
  createService,
  getCounters,
  createCounter,
  getAnalytics,
  joinQueue,
  getTicket,
  getServiceQueue,
  callNextTicket,
  updateTicketStatus,
} from '../services/queueService';

test('auth mock functions return user and token', async () => {
  const customer = await loginUser('customer@queueless.test', '1234');
  expect(customer.user.role).toBe('CUSTOMER');

  const staff = await loginUser('staff@queueless.test', '1234');
  expect(staff.user.role).toBe('STAFF');

  const admin = await loginUser('admin@queueless.test', '1234');
  expect(admin.user.role).toBe('ADMIN');

  const registered = await registerUser('Test User', 'test@queueless.test', '1234');
  expect(registered.user.email).toBe('test@queueless.test');

  const google = await googleLoginUser('fake-google-token');
  expect(google.access_token).toBe('mock-google-token');
});

test('organisation, service, counter, and analytics mocks work', async () => {
  const orgs = await getOrganisations();
  expect(orgs.length).toBeGreaterThan(0);

  const createdSvc = await createService(1, { name: 'Lab Test', prefix: 'LT', avg_service_minutes: 8 });
  expect(createdSvc.name).toBe('Lab Test');

  const services = await getServices(1);
  expect(services.some((s) => s.name === 'Lab Test')).toBe(true);

  const createdCounter = await createCounter(1, { name: 'Counter 3', service_id: 101 });
  expect(createdCounter.name).toBe('Counter 3');

  const counters = await getCounters(1);
  expect(counters.some((c) => c.name === 'Counter 3')).toBe(true);

  const analytics = await getAnalytics(1);
  expect(analytics.total_tickets_today).toBeGreaterThan(0);
});

test('ticket lifecycle mocks work from join to complete', async () => {
  const ticket = await joinQueue(101);
  expect(ticket.status).toBe('WAITING');

  const fetched = await getTicket(ticket.id);
  expect(fetched.id).toBe(ticket.id);

  const queue = await getServiceQueue(101);
  expect(queue.length).toBeGreaterThan(0);

  const called = await callNextTicket(101);
  expect(called.status).toBe('CALLED');

  const completed = await updateTicketStatus(called.id, 'COMPLETED');
  expect(completed.status).toBe('COMPLETED');
});
