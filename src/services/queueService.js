// All data comes from the QueueLess FastAPI backend (Supabase Postgres).
// IDs are UUID strings: pass them through unchanged, never convert them to numbers.
import api from './api';

// ---------- Auth ----------
export async function getCurrentUser() {
  const response = await api.get('/api/auth/me');
  return response.data;
}

export async function loginUser(email, password) {
  const response = await api.post('/api/auth/login', { email, password });
  return response.data;
}

export async function registerUser(name, email, password, role = 'CUSTOMER') {
  const response = await api.post('/api/auth/register', {
    full_name: name,
    email,
    password,
    role,
  });
  return response.data;
}

export async function googleLoginUser(idToken) {
  const response = await api.post('/api/auth/google', { id_token: idToken });
  return response.data;
}

// ---------- Organisations ----------
export async function getOrganisations() {
  const response = await api.get('/api/organisations');
  return response.data;
}

export async function createOrganisation(orgData) {
  const response = await api.post('/api/organisations', orgData);
  return response.data;
}

// ---------- Services ----------
export async function getServices(orgId) {
  const response = await api.get(`/api/organisations/${orgId}/services`);
  return response.data;
}

export async function createService(orgId, serviceData) {
  const response = await api.post(`/api/organisations/${orgId}/services`, serviceData);
  return response.data;
}

export async function updateService(orgId, serviceId, serviceData) {
  const response = await api.patch(
    `/api/organisations/${orgId}/services/${serviceId}`,
    serviceData
  );
  return response.data;
}

// ---------- Counters ----------
export async function getCounters(orgId) {
  const response = await api.get(`/api/organisations/${orgId}/counters`);
  return response.data;
}

export async function createCounter(orgId, counterData) {
  const response = await api.post(`/api/organisations/${orgId}/counters`, counterData);
  return response.data;
}

// Send only what changes, e.g. { is_active: false } to turn a counter off
export async function updateCounter(orgId, counterId, counterData) {
  const response = await api.patch(
    `/api/organisations/${orgId}/counters/${counterId}`,
    counterData
  );
  return response.data;
}

export function isCounterActive(counter) {
  return counter?.is_active !== false;
}

// ---------- Staff members ----------
export async function getStaffMembers(orgId) {
  const response = await api.get(`/api/organisations/${orgId}/members`);
  return response.data;
}

// The person must already have an account; the backend looks them up by email
export async function addStaffMember(orgId, memberData) {
  const response = await api.post(`/api/organisations/${orgId}/members`, memberData);
  return response.data;
}

export async function removeStaffMember(orgId, memberId) {
  await api.delete(`/api/organisations/${orgId}/members/${memberId}`);
  return { ok: true };
}

// ---------- Analytics ----------
export async function getAnalytics(orgId) {
  const response = await api.get(`/api/organisations/${orgId}/analytics`);
  return response.data;
}

// ---------- Tickets ----------
export async function joinQueue(serviceId) {
  const response = await api.post('/api/tickets', { service_id: serviceId });
  return response.data;
}

export async function getMyTickets() {
  const response = await api.get('/api/tickets/me');
  return response.data;
}

export async function getTicket(ticketId) {
  const response = await api.get(`/api/tickets/${ticketId}`);
  return response.data;
}

export async function updateTicketStatus(ticketId, status) {
  const response = await api.patch(`/api/tickets/${ticketId}/status`, { status });
  return response.data;
}

// ---------- Staff queue ----------
export async function getServiceQueue(serviceId) {
  const response = await api.get(`/api/services/${serviceId}/queue`);
  return response.data;
}

// Returns null when nobody is waiting
export async function callNextTicket(serviceId, counterId) {
  const payload = counterId ? { counter_id: counterId } : undefined;
  const response = await api.post(`/api/queues/${serviceId}/call-next`, payload);
  return response.data || null;
}
