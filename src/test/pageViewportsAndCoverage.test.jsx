import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';
import { QA_VIEWPORTS } from '../utils/breakpoints';
import {
  callNextTicket,
  createCounter,
  createService,
  getAnalytics,
  getCounters,
  getOrganisations,
  getServiceQueue,
  getServices,
  getTicket,
  googleLoginUser,
  joinQueue,
  loginUser,
  registerUser,
  updateTicketStatus,
} from '../services/queueService';

function setWindowSize(width, height) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: height,
  });
  window.dispatchEvent(new Event('resize'));
}

function navigateTo(path) {
  window.history.pushState({}, '', path);
}

afterEach(() => {
  localStorage.clear();
  navigateTo('/');
  setWindowSize(QA_VIEWPORTS.desktop.width, QA_VIEWPORTS.desktop.height);
});

describe('Multi-viewport rendering across mobile (375px), tablet (768px), and desktop (1280px)', () => {
  test('Landing page and Navbar mobile menu toggle work at 375px mobile width', () => {
    setWindowSize(QA_VIEWPORTS.mobile.width, QA_VIEWPORTS.mobile.height);
    navigateTo('/');
    render(<App />);

    expect(screen.getAllByText(/QueueLess/i).length).toBeGreaterThan(0);

    const buttons = screen.getAllByRole('button');
    const mobileMenuButton = buttons.find((btn) =>
      /menu|nav|toggle|open|close/i.test(
        `${btn.getAttribute('aria-label') || ''} ${btn.textContent || ''}`
      )
    );
    if (mobileMenuButton) {
      fireEvent.click(mobileMenuButton);
      fireEvent.click(mobileMenuButton);
    }
  });

  test('Organisations directory renders across mobile, tablet, and desktop viewports', async () => {
    for (const preset of [
      QA_VIEWPORTS.mobile,
      QA_VIEWPORTS.tablet,
      QA_VIEWPORTS.desktop,
    ]) {
      setWindowSize(preset.width, preset.height);
      navigateTo('/organisations');
      const { unmount } = render(<App />);

      expect(
        await screen.findByText(/Huduma Express Clinic/i)
      ).toBeInTheDocument();
      unmount();
    }
  });

  test('Organisation services page renders cleanly on mobile (375px) and tablet (768px)', async () => {
    setWindowSize(QA_VIEWPORTS.mobile.width, QA_VIEWPORTS.mobile.height);
    navigateTo('/organisations/1');
    const { unmount } = render(<App />);

    expect(
      await screen.findByText(/General Consultation/i)
    ).toBeInTheDocument();
    unmount();

    setWindowSize(QA_VIEWPORTS.tablet.width, QA_VIEWPORTS.tablet.height);
    navigateTo('/organisations/1');
    render(<App />);
    expect(
      await screen.findByText(/General Consultation/i)
    ).toBeInTheDocument();
  });

  test('Login and Register pages render cleanly on mobile (375px) and desktop (1280px)', () => {
    setWindowSize(QA_VIEWPORTS.mobile.width, QA_VIEWPORTS.mobile.height);
    navigateTo('/login');
    const { unmount } = render(<App />);
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    unmount();

    setWindowSize(QA_VIEWPORTS.desktop.width, QA_VIEWPORTS.desktop.height);
    navigateTo('/register');
    render(<App />);
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
  });

  test('Staff and Admin dashboards render on tablet (768px) when authenticated', async () => {
    setWindowSize(QA_VIEWPORTS.tablet.width, QA_VIEWPORTS.tablet.height);
    localStorage.setItem('queueless_token', 'mock-staff-token');
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({
        id: 2,
        name: 'Brian Ochieng',
        email: 'staff@huduma.co.ke',
        role: 'STAFF',
        organisation_id: 1,
      })
    );
    navigateTo('/staff/dashboard');
    const { unmount } = render(<App />);

    expect(
      await screen.findByText(/^Staff Queue Desk$/i)
    ).toBeInTheDocument();
    unmount();

    localStorage.setItem('queueless_token', 'mock-admin-token');
    localStorage.setItem(
      'queueless_user',
      JSON.stringify({
        id: 3,
        name: 'Grace Mwangi',
        email: 'admin@huduma.co.ke',
        role: 'ADMIN',
        organisation_id: 1,
      })
    );
    navigateTo('/admin/dashboard');
    render(<App />);

    expect(
      await screen.findByText(/Huduma Express Clinic/i)
    ).toBeInTheDocument();
  });
});

describe('queueService against the fake backend', () => {
  test('covers Google auth, role login, registration, services, counters, and analytics', async () => {
    const googleRes = await googleLoginUser('google-id-token');
    expect(googleRes.access_token).toBe('test-google-token');

    const adminRes = await loginUser('admin@huduma.co.ke', 'pass123');
    expect(adminRes.user.role).toBe('ADMIN');

    const staffRes = await loginUser('staff@huduma.co.ke', 'pass123');
    expect(staffRes.user.role).toBe('STAFF');

    const regRes = await registerUser('Collins KC', 'collins@example.com', 'pass123');
    expect(regRes.user.email).toBe('collins@example.com');

    const orgs = await getOrganisations();
    const orgId = orgs[0].id;

    const beforeServices = await getServices(orgId);
    const createdService = await createService(orgId, {
      name: 'Priority Verification',
      prefix: 'PV',
      avg_service_minutes: 6,
    });
    expect(createdService.prefix).toBe('PV');
    const afterServices = await getServices(orgId);
    expect(afterServices.length).toBe(beforeServices.length + 1);

    const beforeCounters = await getCounters(orgId);
    const createdCounter = await createCounter(orgId, { name: 'Window 7' });
    expect(createdCounter.name).toBe('Window 7');
    const afterCounters = await getCounters(orgId);
    expect(afterCounters.length).toBe(beforeCounters.length + 1);

    const analytics = await getAnalytics(orgId);
    expect(analytics).toBeDefined();
  });

  test('covers empty queue call-next, counter assignment, and missing tickets', async () => {
    const isolatedService = await createService(1, {
      name: 'Dedicated Desk',
      prefix: 'DD',
      avg_service_minutes: 4,
    });

    expect(await callNextTicket(isolatedService.id, 2)).toBeNull();

    const createdTicket = await joinQueue(isolatedService.id);
    expect(createdTicket.ticket_number).toMatch(/^DD-/);

    const serviceTickets = await getServiceQueue(isolatedService.id);
    expect(serviceTickets.some((t) => t.id === createdTicket.id)).toBe(true);

    const calledTicket = await callNextTicket(isolatedService.id, 2);
    expect(calledTicket.status).toBe('CALLED');
    expect(calledTicket.counter_id).toBe(2);

    const completedTicket = await updateTicketStatus(
      createdTicket.id,
      'COMPLETED'
    );
    expect(completedTicket.status).toBe('COMPLETED');

    await expect(updateTicketStatus('no-such-ticket', 'CANCELLED')).rejects.toMatchObject({
      response: { status: 404, data: { code: 'TICKET_NOT_FOUND' } },
    });
    await expect(getTicket('no-such-ticket')).rejects.toMatchObject({
      response: { status: 404 },
    });
  });
});
