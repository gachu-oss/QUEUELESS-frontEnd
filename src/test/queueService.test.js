import { afterEach, beforeEach, expect, test } from 'vitest';
import api from '../services/api';
import * as service from '../services/queueService';
import { installFakeApi } from './fakeApi';

const ORG = '6f1d2c3b-1111-4a2b-9c3d-000000000001';
const SERVICE = '6f1d2c3b-2222-4a2b-9c3d-000000000002';
const COUNTER = '6f1d2c3b-3333-4a2b-9c3d-000000000003';
const TICKET = '6f1d2c3b-4444-4a2b-9c3d-000000000004';
const MEMBER = '6f1d2c3b-5555-4a2b-9c3d-000000000005';

let requests;

// Record each request instead of answering it from the fake backend
beforeEach(() => {
  requests = [];
  api.defaults.adapter = (config) => {
    requests.push({
      method: config.method.toUpperCase(),
      url: config.url,
      body: config.data ? JSON.parse(config.data) : undefined,
    });
    return Promise.resolve({ status: 200, statusText: 'OK', headers: {}, config, data: { ok: true } });
  };
});

afterEach(() => {
  installFakeApi();
  localStorage.clear();
});

test('auth functions call the real auth endpoints', async () => {
  await service.getCurrentUser();
  await service.loginUser('amina@example.com', 'secret123');
  await service.registerUser('Amina Wanjiku', 'amina@example.com', 'secret123', 'STAFF');
  await service.googleLoginUser('google-id-token');

  expect(requests).toEqual([
    { method: 'GET', url: '/api/auth/me', body: undefined },
    { method: 'POST', url: '/api/auth/login', body: { email: 'amina@example.com', password: 'secret123' } },
    {
      method: 'POST',
      url: '/api/auth/register',
      body: { full_name: 'Amina Wanjiku', email: 'amina@example.com', password: 'secret123', role: 'STAFF' },
    },
    { method: 'POST', url: '/api/auth/google', body: { id_token: 'google-id-token' } },
  ]);
});

test('register defaults to the CUSTOMER role', async () => {
  await service.registerUser('A', 'a@example.com', 'secret123');
  expect(requests[0].body.role).toBe('CUSTOMER');
});

test('organisation, service, counter, member and analytics calls keep UUIDs as strings', async () => {
  await service.getOrganisations();
  await service.createOrganisation({ name: 'Huduma Clinic' });
  await service.getServices(ORG);
  await service.createService(ORG, { name: 'Teller', prefix: 'TL' });
  await service.updateService(ORG, SERVICE, { is_active: false });
  await service.getCounters(ORG);
  await service.createCounter(ORG, { name: 'Counter 1', service_id: SERVICE });
  await service.updateCounter(ORG, COUNTER, { is_active: false });
  await service.getStaffMembers(ORG);
  await service.addStaffMember(ORG, { email: 'staff@example.com', role: 'STAFF', counter_id: COUNTER });
  await service.getAnalytics(ORG);

  expect(requests.map((r) => `${r.method} ${r.url}`)).toEqual([
    'GET /api/organisations',
    'POST /api/organisations',
    `GET /api/organisations/${ORG}/services`,
    `POST /api/organisations/${ORG}/services`,
    `PATCH /api/organisations/${ORG}/services/${SERVICE}`,
    `GET /api/organisations/${ORG}/counters`,
    `POST /api/organisations/${ORG}/counters`,
    `PATCH /api/organisations/${ORG}/counters/${COUNTER}`,
    `GET /api/organisations/${ORG}/members`,
    `POST /api/organisations/${ORG}/members`,
    `GET /api/organisations/${ORG}/analytics`,
  ]);
  expect(requests[6].body.service_id).toBe(SERVICE);
  expect(requests[7].body).toEqual({ is_active: false });
  expect(requests[9].body.counter_id).toBe(COUNTER);
});

test('removing a staff member sends DELETE and reports success', async () => {
  await expect(service.removeStaffMember(ORG, MEMBER)).resolves.toEqual({ ok: true });
  expect(requests).toEqual([{ method: 'DELETE', url: `/api/organisations/${ORG}/members/${MEMBER}`, body: undefined }]);
});

test('ticket and queue calls send UUIDs unchanged', async () => {
  await service.joinQueue(SERVICE);
  await service.getMyTickets();
  await service.getTicket(TICKET);
  await service.updateTicketStatus(TICKET, 'CANCELLED');
  await service.getServiceQueue(SERVICE);
  await service.callNextTicket(SERVICE, COUNTER);
  await service.callNextTicket(SERVICE);

  expect(requests).toEqual([
    { method: 'POST', url: '/api/tickets', body: { service_id: SERVICE } },
    { method: 'GET', url: '/api/tickets/me', body: undefined },
    { method: 'GET', url: `/api/tickets/${TICKET}`, body: undefined },
    { method: 'PATCH', url: `/api/tickets/${TICKET}/status`, body: { status: 'CANCELLED' } },
    { method: 'GET', url: `/api/services/${SERVICE}/queue`, body: undefined },
    { method: 'POST', url: `/api/queues/${SERVICE}/call-next`, body: { counter_id: COUNTER } },
    { method: 'POST', url: `/api/queues/${SERVICE}/call-next`, body: undefined },
  ]);
});

test('callNextTicket returns null when the backend says nobody is waiting', async () => {
  api.defaults.adapter = (config) =>
    Promise.resolve({ status: 200, statusText: 'OK', headers: {}, config, data: null });
  await expect(service.callNextTicket(SERVICE)).resolves.toBeNull();
});

test('backend errors reach the pages as readable messages with their code', async () => {
  installFakeApi();
  localStorage.setItem('queueless_user', JSON.stringify({ id: 77, role: 'CUSTOMER' }));
  await service.joinQueue(102);
  await expect(service.joinQueue(102)).rejects.toMatchObject({
    response: {
      status: 409,
      data: { code: 'TICKET_ALREADY_ACTIVE', detail: 'You already have an active ticket for this service.' },
    },
  });
});

test('isCounterActive treats a missing flag as on', () => {
  expect(service.isCounterActive({ is_active: true })).toBe(true);
  expect(service.isCounterActive({})).toBe(true);
  expect(service.isCounterActive({ is_active: false })).toBe(false);
});
