import api, { shouldUseMocks } from './api';
import {
  mockUsers,
  mockOrganisations,
  mockServices,
  mockCounters,
  mockStaffMembers,
  mockTickets,
  mockAnalytics,
} from '../mocks/mockData';

const ACTIVE_STATUSES = ['WAITING', 'CALLED', 'SERVING'];

let organisations = mockOrganisations.map((o) => ({ ...o }));
let tickets = mockTickets.map((t) => ({ ...t }));
let services = mockServices.map((s) => ({ ...s }));
let counters = mockCounters.map((c) => ({ ...c }));
let staffMembers = mockStaffMembers.map((m) => ({ ...m }));

function getStoredUserId() {
  try {
    const raw = localStorage.getItem('queueless_user');
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed?.id ?? 1;
  } catch {
    return 1;
  }
}

export async function getCurrentUser() {
  if (shouldUseMocks()) {
    try {
      const raw = localStorage.getItem('queueless_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  const response = await api.get('/api/auth/me');
  return response.data;
}

export async function loginUser(email, password) {
  if (shouldUseMocks()) {
    if (email.includes('admin')) {
      return { access_token: 'mock-admin-token', user: mockUsers.admin };
    }
    if (email.includes('staff')) {
      return { access_token: 'mock-staff-token', user: mockUsers.staff };
    }
    return { access_token: 'mock-customer-token', user: mockUsers.customer };
  }

  const response = await api.post('/api/auth/login', { email, password });
  return response.data;
}

export async function registerUser(name, email, password, role = 'CUSTOMER') {
  if (shouldUseMocks()) {
    const newUser = {
      id: Date.now(),
      name,
      full_name: name,
      email,
      role,
      organisation_id: role === 'CUSTOMER' ? null : 1,
    };
    return { access_token: 'mock-new-user-token', user: newUser };
  }

  const response = await api.post('/api/auth/register', {
    full_name: name,
    email,
    password,
    role,
  });
  return response.data;
}

export async function googleLoginUser(idToken) {
  if (shouldUseMocks()) {
    return { access_token: 'mock-google-token', user: mockUsers.customer };
  }

  const response = await api.post('/api/auth/google', { id_token: idToken });
  return response.data;
}

export async function getOrganisations() {
  if (shouldUseMocks()) {
    return organisations.filter((org) => org.is_active !== false);
  }

  const response = await api.get('/api/organisations');
  return response.data;
}

export async function createOrganisation(orgData) {
  if (shouldUseMocks()) {
    const newOrg = {
      id: Date.now(),
      is_active: true,
      ...orgData,
    };
    organisations.push(newOrg);
    return newOrg;
  }

  const response = await api.post('/api/organisations', orgData);
  return response.data;
}

export async function getServices(orgId) {
  if (shouldUseMocks()) {
    return services
      .filter((service) => service.organisation_id === Number(orgId))
      .map((service) => ({
        ...service,
        waiting_count: tickets.filter(
          (ticket) => ticket.service_id === service.id && ticket.status === 'WAITING'
        ).length,
      }));
  }

  const response = await api.get(`/api/organisations/${orgId}/services`);
  return response.data;
}

export async function createService(orgId, serviceData) {
  if (shouldUseMocks()) {
    const newService = {
      id: Date.now(),
      organisation_id: Number(orgId),
      is_active: true,
      waiting_count: 0,
      ...serviceData,
    };
    services.push(newService);
    return newService;
  }

  const response = await api.post(`/api/organisations/${orgId}/services`, serviceData);
  return response.data;
}

export async function updateService(orgId, serviceId, serviceData) {
  if (shouldUseMocks()) {
    const index = services.findIndex((s) => s.id === Number(serviceId));
    if (index === -1) return null;
    services[index] = { ...services[index], ...serviceData };
    return { ...services[index] };
  }

  const response = await api.patch(
    `/api/organisations/${orgId}/services/${serviceId}`,
    serviceData
  );
  return response.data;
}

export async function getCounters(orgId) {
  if (shouldUseMocks()) {
    return counters.filter((counter) => counter.organisation_id === Number(orgId));
  }

  const response = await api.get(`/api/organisations/${orgId}/counters`);
  return response.data;
}

export async function createCounter(orgId, counterData) {
  if (shouldUseMocks()) {
    const newCounter = {
      id: Date.now(),
      organisation_id: Number(orgId),
      is_active: true,
      ...counterData,
    };
    counters.push(newCounter);
    return newCounter;
  }

  const response = await api.post(`/api/organisations/${orgId}/counters`, counterData);
  return response.data;
}

export async function getStaffMembers(orgId) {
  if (shouldUseMocks()) {
    return staffMembers.filter(
      (member) => member.organisation_id === Number(orgId)
    );
  }

  const response = await api.get(`/api/organisations/${orgId}/members`);
  return response.data;
}

export async function addStaffMember(orgId, memberData) {
  if (shouldUseMocks()) {
    const displayName = memberData.full_name || memberData.name;
    const newMember = {
      id: Date.now(),
      organisation_id: Number(orgId),
      counter_id: null,
      ...memberData,
      name: displayName,
      full_name: displayName,
    };
    staffMembers.push(newMember);
    return newMember;
  }

  const response = await api.post(`/api/organisations/${orgId}/members`, memberData);
  return response.data;
}

export async function removeStaffMember(orgId, memberId) {
  if (shouldUseMocks()) {
    staffMembers = staffMembers.filter((m) => m.id !== Number(memberId));
    return { ok: true };
  }

  const response = await api.delete(
    `/api/organisations/${orgId}/members/${memberId}`
  );
  return response.data;
}

export async function getAnalytics(orgId) {
  if (shouldUseMocks()) {
    return { ...mockAnalytics, organisation_id: Number(orgId) };
  }

  const response = await api.get(`/api/organisations/${orgId}/analytics`);
  return response.data;
}

export async function joinQueue(serviceId) {
  if (shouldUseMocks()) {
    const service =
      services.find((item) => item.id === Number(serviceId)) || services[0];
    const userId = getStoredUserId();

    const existing = tickets.find(
      (ticket) =>
        ticket.service_id === service.id &&
        ticket.user_id === userId &&
        ACTIVE_STATUSES.includes(ticket.status)
    );

    if (existing) {
      const error = new Error('You already have an active ticket for this service.');
      error.response = {
        status: 409,
        data: {
          code: 'TICKET_ALREADY_ACTIVE',
          detail: 'You already have an active ticket for this service.',
        },
      };
      error.userMessage = 'You already have an active ticket for this service.';
      throw error;
    }

    const waitingAhead = tickets.filter(
      (ticket) => ticket.service_id === service.id && ticket.status === 'WAITING'
    ).length;

    const newTicket = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      ticket_number: `${service.prefix}-${String(tickets.length + 1).padStart(3, '0')}`,
      service_id: service.id,
      service_name: service.name,
      user_id: userId,
      status: 'WAITING',
      position: waitingAhead + 1,
      estimated_wait_minutes: waitingAhead * service.avg_service_minutes,
      counter_id: null,
      created_at: new Date().toISOString(),
    };
    tickets.push(newTicket);
    return { ...newTicket };
  }

  const response = await api.post('/api/tickets', { service_id: Number(serviceId) });
  return response.data;
}

export async function getMyTickets() {
  if (shouldUseMocks()) {
    const userId = getStoredUserId();
    return tickets
      .filter((ticket) => ticket.user_id === userId)
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  }

  const response = await api.get('/api/tickets/me');
  return response.data;
}

export async function getTicket(ticketId) {
  if (shouldUseMocks()) {
    return tickets.find((ticket) => ticket.id === Number(ticketId)) || null;
  }

  const response = await api.get(`/api/tickets/${ticketId}`);
  return response.data;
}

export async function getServiceQueue(serviceId) {
  if (shouldUseMocks()) {
    return tickets.filter((ticket) => ticket.service_id === Number(serviceId));
  }

  const response = await api.get(`/api/services/${serviceId}/queue`);
  return response.data;
}

export async function callNextTicket(serviceId, counterId) {
  if (shouldUseMocks()) {
    const nextTicket = tickets.find(
      (ticket) =>
        ticket.service_id === Number(serviceId) && ticket.status === 'WAITING'
    );
    if (!nextTicket) return null;

    nextTicket.status = 'CALLED';
    if (counterId) nextTicket.counter_id = Number(counterId);
    return { ...nextTicket };
  }

  const payload = counterId ? { counter_id: Number(counterId) } : undefined;
  const response = await api.post(`/api/queues/${serviceId}/call-next`, payload);
  return response.data;
}

export async function updateTicketStatus(ticketId, status) {
  if (shouldUseMocks()) {
    const ticket = tickets.find((item) => item.id === Number(ticketId));
    if (!ticket) return null;

    ticket.status = status;
    return { ...ticket };
  }

  const response = await api.patch(`/api/tickets/${ticketId}/status`, { status });
  return response.data;
}
