// An in-memory stand-in for the QueueLess FastAPI backend, used by tests only.
// It plugs into the real Axios client, so tests exercise the real request code in
// src/services/queueService.js and the real error handling in src/services/api.js.
// Errors use the backend's shape: { detail: { code, message } }.
import { AxiosError } from 'axios';
import api from '../services/api';
import {
  mockAnalytics,
  mockCounters,
  mockOrganisations,
  mockServices,
  mockStaffMembers,
  mockTickets,
  mockUsers,
} from './fixtures';

const ACTIVE = ['WAITING', 'CALLED', 'SERVING'];
const copy = (rows) => rows.map((row) => ({ ...row }));
const same = (a, b) => String(a) === String(b);

function freshDb() {
  return {
    users: Object.values(mockUsers).map((u) => ({ ...u })),
    organisations: copy(mockOrganisations),
    services: copy(mockServices),
    counters: copy(mockCounters),
    members: copy(mockStaffMembers),
    tickets: copy(mockTickets),
    nextId: 5000,
  };
}

let db = freshDb();

export function resetFakeApi() {
  db = freshDb();
}

function newId() {
  db.nextId += 1;
  return db.nextId;
}

function fail(config, status, code, message) {
  const response = { status, statusText: code, data: { detail: { code, message } }, headers: {}, config };
  return Promise.reject(new AxiosError(message, String(status), config, null, response));
}

function ok(config, data, status = 200) {
  return Promise.resolve({ status, statusText: 'OK', data, headers: {}, config });
}

// Who is calling: the logged-in user saved by AuthContext (tests seed it in localStorage)
function currentUser() {
  try {
    return JSON.parse(localStorage.getItem('queueless_user') || 'null');
  } catch {
    return null;
  }
}

function userForEmail(email = '') {
  if (email.includes('admin')) return mockUsers.admin;
  if (email.includes('staff')) return mockUsers.staff;
  return mockUsers.customer;
}

// Like the backend: a turned-off counter can't get staff or call customers
function inactiveCounterError(config, counterId) {
  if (!counterId) return null;
  const counter = db.counters.find((c) => same(c.id, counterId));
  if (!counter) return fail(config, 404, 'COUNTER_NOT_FOUND', 'Counter not found in this organisation.');
  if (counter.is_active === false) return fail(config, 400, 'COUNTER_INACTIVE', 'This counter is turned off.');
  return null;
}

function withWaitingCount(service) {
  const waiting = db.tickets.filter((t) => same(t.service_id, service.id) && t.status === 'WAITING');
  return { ...service, waiting_count: waiting.length };
}

const routes = [
  // ---------- Auth ----------
  ['get', /^\/api\/auth\/me$/, ({ config }) => {
    const user = currentUser();
    return user ? ok(config, user) : fail(config, 401, 'NOT_AUTHENTICATED', 'Please log in to continue.');
  }],
  ['post', /^\/api\/auth\/login$/, ({ config, body }) => {
    const user = userForEmail(body.email);
    return ok(config, { access_token: `test-${user.role.toLowerCase()}-token`, token_type: 'bearer', user });
  }],
  ['post', /^\/api\/auth\/register$/, ({ config, body }) => {
    if (body.role === 'ADMIN') {
      // Like the backend: admin accounts can't be created by signing up
      return Promise.reject(new AxiosError('Validation error', '422', config, null, {
        status: 422, statusText: 'Unprocessable Entity', headers: {}, config,
        data: { detail: [{ msg: "Value error, Admin accounts can't be created by signing up" }] },
      }));
    }
    if (db.users.some((u) => u.email === body.email)) {
      return fail(config, 409, 'EMAIL_ALREADY_REGISTERED', 'An account with this email already exists.');
    }
    const user = { id: newId(), full_name: body.full_name, email: body.email, role: body.role || 'CUSTOMER', organisation_id: null };
    db.users.push(user);
    return ok(config, { access_token: 'test-new-user-token', token_type: 'bearer', user }, 201);
  }],
  ['post', /^\/api\/auth\/google$/, ({ config }) =>
    ok(config, { access_token: 'test-google-token', token_type: 'bearer', user: mockUsers.customer })],

  // ---------- Organisations ----------
  ['get', /^\/api\/organisations$/, ({ config }) => ok(config, db.organisations)],
  ['post', /^\/api\/organisations$/, ({ config, body }) => {
    const org = { id: newId(), slug: String(body.name).toLowerCase().replace(/\s+/g, '-'), ...body };
    db.organisations.push(org);
    return ok(config, org, 201);
  }],

  // ---------- Services ----------
  ['get', /^\/api\/organisations\/([^/]+)\/services$/, ({ config, params: [orgId] }) =>
    ok(config, db.services.filter((s) => same(s.organisation_id, orgId)).map(withWaitingCount))],
  ['post', /^\/api\/organisations\/([^/]+)\/services$/, ({ config, body, params: [orgId] }) => {
    const service = { id: newId(), organisation_id: orgId, is_active: true, avg_service_minutes: 10, ...body };
    db.services.push(service);
    return ok(config, withWaitingCount(service), 201);
  }],
  ['patch', /^\/api\/organisations\/([^/]+)\/services\/([^/]+)$/, ({ config, body, params: [, serviceId] }) => {
    const service = db.services.find((s) => same(s.id, serviceId));
    if (!service) return fail(config, 404, 'SERVICE_NOT_FOUND', 'Service not found in this organisation.');
    Object.assign(service, body);
    return ok(config, withWaitingCount(service));
  }],

  // ---------- Counters ----------
  ['get', /^\/api\/organisations\/([^/]+)\/counters$/, ({ config, params: [orgId] }) =>
    ok(config, db.counters.filter((c) => same(c.organisation_id, orgId)))],
  ['post', /^\/api\/organisations\/([^/]+)\/counters$/, ({ config, body, params: [orgId] }) => {
    const counter = { id: newId(), organisation_id: orgId, is_active: true, service_id: null, ...body };
    db.counters.push(counter);
    return ok(config, counter, 201);
  }],
  ['patch', /^\/api\/organisations\/([^/]+)\/counters\/([^/]+)$/, ({ config, body, params: [orgId, counterId] }) => {
    const counter = db.counters.find((c) => same(c.id, counterId) && same(c.organisation_id, orgId));
    if (!counter) return fail(config, 404, 'COUNTER_NOT_FOUND', 'Counter not found in this organisation.');
    Object.assign(counter, body);
    return ok(config, { ...counter });
  }],

  // ---------- Members ----------
  ['get', /^\/api\/organisations\/([^/]+)\/members$/, ({ config, params: [orgId] }) =>
    ok(config, db.members.filter((m) => same(m.organisation_id, orgId)))],
  ['post', /^\/api\/organisations\/([^/]+)\/members$/, ({ config, body, params: [orgId] }) => {
    const account = db.users.find((u) => u.email === body.email);
    const fullName = account?.full_name || body.full_name || body.name;
    const role = body.role === 'ADMIN' ? 'ORG_ADMIN' : body.role || 'STAFF';
    const inactive = inactiveCounterError(config, body.counter_id);
    if (inactive) return inactive;
    const member = {
      id: newId(), user_id: account?.id ?? newId(), organisation_id: orgId, full_name: fullName,
      email: body.email, role, counter_id: body.counter_id ?? null, is_active: true,
    };
    db.members.push(member);
    return ok(config, member, 201);
  }],
  ['delete', /^\/api\/organisations\/([^/]+)\/members\/([^/]+)$/, ({ config, params: [, memberId] }) => {
    db.members = db.members.filter((m) => !same(m.id, memberId));
    return ok(config, '', 204);
  }],

  // ---------- Analytics ----------
  ['get', /^\/api\/organisations\/([^/]+)\/analytics$/, ({ config, params: [orgId] }) =>
    ok(config, { ...mockAnalytics, organisation_id: orgId })],

  // ---------- Tickets ----------
  ['post', /^\/api\/tickets$/, ({ config, body }) => {
    const service = db.services.find((s) => same(s.id, body.service_id) && s.is_active !== false);
    if (!service) return fail(config, 404, 'SERVICE_NOT_FOUND', 'This service is not available.');
    const customerId = currentUser()?.id ?? mockUsers.customer.id;
    if (db.tickets.some((t) => same(t.service_id, service.id) && same(t.customer_id, customerId) && ACTIVE.includes(t.status))) {
      return fail(config, 409, 'TICKET_ALREADY_ACTIVE', 'You already have an active ticket for this service.');
    }
    const ahead = db.tickets.filter((t) => same(t.service_id, service.id) && t.status === 'WAITING').length;
    const ticket = {
      id: newId(),
      ticket_number: `${service.prefix}-${String(db.tickets.length + 1).padStart(3, '0')}`,
      service_id: service.id,
      service_name: service.name,
      customer_id: customerId,
      status: 'WAITING',
      position: ahead + 1,
      estimated_wait_minutes: ahead * service.avg_service_minutes,
      counter_id: null,
      created_at: new Date().toISOString(),
    };
    db.tickets.push(ticket);
    return ok(config, ticket, 201);
  }],
  ['get', /^\/api\/tickets\/me$/, ({ config }) => {
    const customerId = currentUser()?.id ?? mockUsers.customer.id;
    const mine = db.tickets
      .filter((t) => same(t.customer_id, customerId))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    return ok(config, mine);
  }],
  ['get', /^\/api\/tickets\/([^/]+)$/, ({ config, params: [ticketId] }) => {
    const ticket = db.tickets.find((t) => same(t.id, ticketId));
    return ticket ? ok(config, ticket) : fail(config, 404, 'TICKET_NOT_FOUND', 'Ticket not found.');
  }],
  ['patch', /^\/api\/tickets\/([^/]+)\/status$/, ({ config, body, params: [ticketId] }) => {
    const ticket = db.tickets.find((t) => same(t.id, ticketId));
    if (!ticket) return fail(config, 404, 'TICKET_NOT_FOUND', 'Ticket not found.');
    ticket.status = body.status;
    return ok(config, { ...ticket });
  }],

  // ---------- Staff queue ----------
  ['get', /^\/api\/services\/([^/]+)\/queue$/, ({ config, params: [serviceId] }) =>
    ok(config, db.tickets.filter((t) => same(t.service_id, serviceId)))],
  ['post', /^\/api\/queues\/([^/]+)\/call-next$/, ({ config, body, params: [serviceId] }) => {
    const inactive = inactiveCounterError(config, body?.counter_id);
    if (inactive) return inactive;
    const next = db.tickets.find((t) => same(t.service_id, serviceId) && t.status === 'WAITING');
    if (!next) return ok(config, null);
    next.status = 'CALLED';
    if (body?.counter_id) next.counter_id = body.counter_id;
    return ok(config, { ...next });
  }],
];

function fakeAdapter(config) {
  const path = (config.url || '').replace(/^https?:\/\/[^/]+/, '').split('?')[0];
  const method = (config.method || 'get').toLowerCase();
  let body = config.data;
  if (typeof body === 'string' && body) {
    try {
      body = JSON.parse(body);
    } catch {
      // leave non-JSON bodies as they are
    }
  }

  for (const [routeMethod, pattern, handler] of routes) {
    const match = routeMethod === method && path.match(pattern);
    if (match) return handler({ config, body: body || {}, params: match.slice(1) });
  }
  return fail(config, 404, 'NOT_FOUND', `Fake API has no route for ${method.toUpperCase()} ${path}`);
}

export function installFakeApi() {
  api.defaults.adapter = fakeAdapter;
}
