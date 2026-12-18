// Sample data for tests only. The app itself always talks to the real backend.

export const mockUsers = {
  customer: {
    id: 1,
    full_name: 'Amina Wanjiku',
    email: 'customer@queueless.test',
    role: 'CUSTOMER',
    organisation_id: null,
  },
  staff: {
    id: 2,
    full_name: 'Brian Ochieng',
    email: 'staff@queueless.test',
    role: 'STAFF',
    organisation_id: 1,
  },
  admin: {
    id: 3,
    full_name: 'Grace Muthoni',
    email: 'admin@queueless.test',
    role: 'ADMIN',
    organisation_id: 1,
  },
};

export const mockOrganisations = [
  {
    id: 1,
    name: 'Huduma Express Clinic',
    description: 'General consultations and pharmacy pickup.',
    location: 'Nairobi CBD',
    is_active: true,
  },
  {
    id: 2,
    name: 'Westlands Service Center',
    description: 'Customer support and account services.',
    location: 'Westlands',
    is_active: true,
  },
];

export const mockServices = [
  {
    id: 101,
    organisation_id: 1,
    name: 'General Consultation',
    prefix: 'GC',
    avg_service_minutes: 10,
    waiting_count: 2,
    is_active: true,
  },
  {
    id: 102,
    organisation_id: 1,
    name: 'Pharmacy Pickup',
    prefix: 'PH',
    avg_service_minutes: 5,
    waiting_count: 0,
    is_active: true,
  },
  {
    id: 201,
    organisation_id: 2,
    name: 'Account Opening',
    prefix: 'AO',
    avg_service_minutes: 12,
    waiting_count: 0,
    is_active: true,
  },
];

export const mockCounters = [
  { id: 1, organisation_id: 1, service_id: 101, name: 'Counter 1', is_active: true },
  { id: 2, organisation_id: 1, service_id: 102, name: 'Counter 2', is_active: true },
];

export const mockStaffMembers = [
  {
    id: 2,
    full_name: 'Brian Ochieng',
    name: 'Brian Ochieng',
    email: 'staff@queueless.test',
    role: 'STAFF',
    organisation_id: 1,
    counter_id: 1,
  },
  {
    id: 3,
    full_name: 'Grace Muthoni',
    name: 'Grace Muthoni',
    email: 'admin@queueless.test',
    role: 'ORG_ADMIN',
    organisation_id: 1,
    counter_id: 2,
  },
];

export const mockTickets = [
  {
    id: 1001,
    ticket_number: 'GC-001',
    service_id: 101,
    service_name: 'General Consultation',
    customer_id: 5,
    status: 'WAITING',
    position: 1,
    estimated_wait_minutes: 0,
    counter_id: null,
    created_at: '2026-12-16T08:00:00Z',
  },
  {
    id: 1002,
    ticket_number: 'GC-002',
    service_id: 101,
    service_name: 'General Consultation',
    customer_id: 4,
    status: 'WAITING',
    position: 2,
    estimated_wait_minutes: 10,
    counter_id: null,
    created_at: '2026-12-16T08:05:00Z',
  },
  {
    id: 1003,
    ticket_number: 'PH-001',
    service_id: 102,
    service_name: 'Pharmacy Pickup',
    customer_id: 1,
    status: 'COMPLETED',
    position: null,
    estimated_wait_minutes: 0,
    counter_id: 2,
    created_at: '2026-12-16T07:30:00Z',
  },
];

export const mockAnalytics = {
  organisation_id: 1,
  total_tickets_today: 24,
  waiting_count: 5,
  called_count: 0,
  serving_count: 2,
  completed_count: 16,
  skipped_count: 1,
  cancelled_count: 0,
  avg_wait_minutes: 11,
};
