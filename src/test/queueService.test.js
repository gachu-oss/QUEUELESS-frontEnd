import { vi } from 'vitest';
import api from '../services/api';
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

test('api interceptor attaches JWT token when saved in localStorage', () => {
  const handler = api.interceptors.request.handlers[0].fulfilled;

  const noTokenConfig = handler({ headers: {} });
  expect(noTokenConfig.headers.Authorization).toBeUndefined();

  localStorage.setItem('queueless_token', 'my-jwt-token');
  const withTokenConfig = handler({ headers: {} });
  expect(withTokenConfig.headers.Authorization).toBe('Bearer my-jwt-token');
  localStorage.clear();
});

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

  // Joining twice for the same service & user is blocked while active
  localStorage.setItem('queueless_user', JSON.stringify({ id: 77, role: 'CUSTOMER' }));
  const dupFirst = await joinQueue(102);
  await expect(joinQueue(102)).rejects.toMatchObject({
    response: { status: 409, data: { code: 'TICKET_ALREADY_ACTIVE' } },
  });
  await updateTicketStatus(dupFirst.id, 'CANCELLED');
  localStorage.clear();
});

test('real API mode calls Axios endpoints when VITE_USE_MOCKS is false', async () => {
  vi.stubEnv('VITE_USE_MOCKS', 'false');
  vi.resetModules();

  const { default: liveApi } = await import('../services/api');
  const liveService = await import('../services/queueService');

  vi.spyOn(liveApi, 'get').mockResolvedValue({ data: [] });
  vi.spyOn(liveApi, 'post').mockResolvedValue({ data: { ok: true } });
  vi.spyOn(liveApi, 'patch').mockResolvedValue({ data: { status: 'SERVING' } });
  vi.spyOn(liveApi, 'delete').mockResolvedValue({ data: { ok: true } });

  await liveService.getCurrentUser();
  await liveService.loginUser('a@b.com', '123');
  await liveService.registerUser('A', 'a@b.com', '123');
  await liveService.googleLoginUser('token');
  await liveService.getOrganisations();
  await liveService.createOrganisation({ name: 'Org' });
  await liveService.getServices(1);
  await liveService.createService(1, {});
  await liveService.updateService(1, 10, { is_active: false });
  await liveService.getCounters(1);
  await liveService.createCounter(1, {});
  await liveService.getStaffMembers(1);
  await liveService.addStaffMember(1, { name: 'A', email: 'a@b.com' });
  await liveService.removeStaffMember(1, 2);
  await liveService.getAnalytics(1);
  await liveService.joinQueue(101);
  await liveService.getMyTickets();
  await liveService.getTicket(1);
  await liveService.getServiceQueue(101);
  await liveService.callNextTicket(101, 2);
  await liveService.updateTicketStatus(1, 'SERVING');

  expect(liveApi.post).toHaveBeenCalled();
  expect(liveApi.get).toHaveBeenCalled();
  expect(liveApi.patch).toHaveBeenCalled();
  expect(liveApi.delete).toHaveBeenCalled();

  vi.unstubAllEnvs();
});
