import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import ConnectionBanner from '../components/ConnectionBanner';
import DigitalTicketPass from '../components/DigitalTicketPass';
import ResponsiveModal from '../components/ResponsiveModal';
import ResponsiveTabs from '../components/ResponsiveTabs';

function setNavigatorOnline(value) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    writable: true,
    value,
  });
}

afterEach(() => {
  setNavigatorOnline(true);
});

describe('ConnectionBanner', () => {
  test('renders nothing while online initially and shows recovery notice after reconnect', () => {
    setNavigatorOnline(true);
    const onRetry = vi.fn();
    render(<ConnectionBanner onRetry={onRetry} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    act(() => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/appear to be offline/i);
    fireEvent.click(screen.getByRole('button', { name: 'Retry Now' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    act(() => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });

    expect(screen.getByRole('status')).toHaveTextContent(/Connection restored/i);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('DigitalTicketPass', () => {
  test('renders ticket details, wait duration, and handles refresh and cancel actions', () => {
    const onRefresh = vi.fn();
    const onCancel = vi.fn();

    render(
      <DigitalTicketPass
        ticket={{
          id: 42,
          ticket_number: 'GC-042',
          service_name: 'General Consultation',
          status: 'WAITING',
          position: 3,
          estimated_wait_minutes: 15,
          counter_id: null,
        }}
        organisationName="Huduma Express Clinic"
        onRefresh={onRefresh}
        onCancel={onCancel}
      />
    );

    expect(screen.getByText('Huduma Express Clinic')).toBeInTheDocument();
    expect(screen.getByText('General Consultation')).toBeInTheDocument();
    expect(screen.getByText('GC-042')).toBeInTheDocument();
    expect(screen.getByText('#3')).toBeInTheDocument();
    expect(screen.getByText('15 mins')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh Status' }));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Leave Queue' }));
    expect(onCancel).toHaveBeenCalledWith(42);
  });

  test('renders closed state for completed tickets and returns null when ticket is missing', () => {
    const { rerender, container } = render(
      <DigitalTicketPass
        ticket={{
          id: 99,
          ticket_number: 'LB-009',
          service_name: 'Laboratory',
          status: 'COMPLETED',
          counter_id: 'c2b7e7d0-0000-4000-8000-000000000002',
          counter_name: 'Desk 2',
        }}
      />
    );

    expect(screen.getByText('Closed')).toBeInTheDocument();
    expect(screen.getByText('Desk 2')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Leave Queue' })
    ).not.toBeInTheDocument();

    rerender(<DigitalTicketPass ticket={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('ResponsiveModal', () => {
  test('opens with bottom-sheet mobile layout, closes on Escape, backdrop click, and close button', () => {
    const onClose = vi.fn();

    render(
      <ResponsiveModal
        isOpen
        onClose={onClose}
        title="Confirm Queue Action"
        subtitle="Review visitor ticket details"
        footer={<button type="button">Confirm</button>}
      >
        <p>Modal body content</p>
      </ResponsiveModal>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('items-end');
    expect(dialog.className).toContain('sm:items-center');
    expect(screen.getByText('Confirm Queue Action')).toBeInTheDocument();
    expect(screen.getByText('Modal body content')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe('ResponsiveTabs', () => {
  test('switches tabs on click and keyboard arrow/Home/End navigation', () => {
    const onChange = vi.fn();
    const tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'services', label: 'Services', count: 4 },
      { id: 'counters', label: 'Counters', count: 2 },
    ];

    render(<ResponsiveTabs tabs={tabs} activeTab="overview" onChange={onChange} />);

    const servicesTab = screen.getByRole('tab', { name: /Services/i });
    fireEvent.click(servicesTab);
    expect(onChange).toHaveBeenCalledWith('services');

    const overviewTab = screen.getByRole('tab', { name: /Overview/i });
    fireEvent.keyDown(overviewTab, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('services');

    fireEvent.keyDown(overviewTab, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenCalledWith('counters');

    fireEvent.keyDown(overviewTab, { key: 'End' });
    expect(onChange).toHaveBeenCalledWith('counters');

    fireEvent.keyDown(servicesTab, { key: 'Home' });
    expect(onChange).toHaveBeenCalledWith('overview');
  });
});
