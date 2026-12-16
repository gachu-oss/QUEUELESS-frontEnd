import api, { shouldUseMocks } from './api';
import {
  mockUsers,
  mockOrganisations,
  mockServices,
  mockCounters,
  mockTickets,
  mockAnalytics,
} from '../mocks/mockData';

let tickets = [...mockTickets];
let services = [...mockServices];
let counters = [...mockCounters];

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
      organisation_id: 1,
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
    return mockOrganisations;
  }

  const response = await api.get('/api/organisations');
  return response.data;
}

export async function getServices(orgId) {
  if (shouldUseMocks()) {
    return services.filter((service) => service.organisation_id === Number(orgId));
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
      ...serviceData,
    };
    services.push(newService);
    return newService;
  }

  const response = await api.post(`/api/organisations/${orgId}/services`, serviceData);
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

export async function getAnalytics(orgId) {
  if (shouldUseMocks()) {
    return mockAnalytics;
  }

  const response = await api.get(`/api/organisations/${orgId}/analytics`);
  return response.data;
}

export async function joinQueue(serviceId) {
  if (shouldUseMocks()) {
    const service = services.find((item) => item.id === Number(serviceId)) || services[0];
    const waitingAhead = tickets.filter(
      (ticket) => ticket.service_id === service.id && ticket.status === 'WAITING'
    ).length;

    const newTicket = {
      id: Date.now(),
      ticket_number: `${service.prefix}-${String(tickets.length + 1).padStart(3, '0')}`,
      service_id: service.id,
      service_name: service.name,
      user_id: 1,
      status: 'WAITING',
      position: waitingAhead + 1,
      estimated_wait_minutes: (waitingAhead + 1) * service.avg_service_minutes,
      counter_id: null,
    };
    tickets.push(newTicket);
    return newTicket;
  }

  const response = await api.post('/api/tickets', { service_id: serviceId });
  return response.data;
}

export async function getTicket(ticketId) {
  if (shouldUseMocks()) {
    return tickets.find((ticket) => ticket.id === Number(ticketId)) || tickets[0];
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
      (ticket) => ticket.service_id === Number(serviceId) && ticket.status === 'WAITING'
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
