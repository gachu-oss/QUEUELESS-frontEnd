import { describe, test, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ResponsiveContainer from '../components/ResponsiveContainer';
import ResponsiveGrid from '../components/ResponsiveGrid';
import ResponsiveDataView from '../components/ResponsiveDataView';
import MobileActionBar from '../components/MobileActionBar';
import Footer from '../components/Footer';
import ViewportIndicator from '../components/ViewportIndicator';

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

afterEach(() => {
  setWindowSize(1280, 800);
});

describe('ResponsiveContainer and ResponsiveGrid', () => {
  test('ResponsiveContainer applies size variants, padding, and semantic tags', () => {
    const { rerender } = render(
      <ResponsiveContainer size="narrow" as="section" className="custom-box">
        <p>Narrow content</p>
      </ResponsiveContainer>
    );

    const section = screen.getByText('Narrow content').parentElement;
    expect(section.tagName).toBe('SECTION');
    expect(section.className).toContain('max-w-3xl');
    expect(section.className).toContain('px-4');
    expect(section.className).toContain('custom-box');

    rerender(
      <ResponsiveContainer size="wide" padded={false}>
        <p>Wide unpadded</p>
      </ResponsiveContainer>
    );
    const wideBox = screen.getByText('Wide unpadded').parentElement;
    expect(wideBox.className).toContain('max-w-7xl');
    expect(wideBox.className).not.toContain('px-4');
  });

  test('ResponsiveGrid applies mobile-first column and gap classes', () => {
    const { rerender } = render(
      <ResponsiveGrid cols={4} gap="lg">
        <div>Item 1</div>
        <div>Item 2</div>
      </ResponsiveGrid>
    );

    const grid = screen.getByText('Item 1').parentElement;
    expect(grid.className).toContain('grid-cols-1');
    expect(grid.className).toContain('sm:grid-cols-2');
    expect(grid.className).toContain('lg:grid-cols-4');
    expect(grid.className).toContain('gap-6');

    rerender(
      <ResponsiveGrid cols={1} gap="sm">
        <div>Single Col</div>
      </ResponsiveGrid>
    );
    const singleGrid = screen.getByText('Single Col').parentElement;
    expect(singleGrid.className).toContain('grid-cols-1');
    expect(singleGrid.className).toContain('gap-3');
  });
});

describe('ResponsiveDataView and MobileActionBar', () => {
  const columns = [
    { key: 'ticket_number', label: 'Ticket' },
    {
      key: 'status',
      label: 'Status',
      render: (value) => <span>Status: {value}</span>,
    },
  ];

  const sampleRows = [
    { id: 101, ticket_number: 'GC-001', status: 'WAITING' },
    { id: 102, ticket_number: 'GC-002', status: 'SERVING' },
  ];

  test('renders empty state when data array is empty', () => {
    render(
      <ResponsiveDataView
        columns={columns}
        data={[]}
        emptyTitle="Queue Empty"
        emptyDescription="No visitors waiting right now."
      />
    );

    expect(screen.getByText('Queue Empty')).toBeInTheDocument();
    expect(
      screen.getByText('No visitors waiting right now.')
    ).toBeInTheDocument();
  });

  test('renders desktop table and mobile stacked cards with custom actions', () => {
    const onInspect = vi.fn();

    render(
      <ResponsiveDataView
        columns={columns}
        data={sampleRows}
        renderMobileActions={(row) => (
          <button type="button" onClick={() => onInspect(row.id)}>
            Inspect {row.ticket_number}
          </button>
        )}
      />
    );

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-card-list')).toBeInTheDocument();
    expect(screen.getAllByText('GC-001').length).toBe(2);
    expect(screen.getAllByText('Status: WAITING').length).toBe(2);

    fireEvent.click(screen.getByRole('button', { name: 'Inspect GC-001' }));
    expect(onInspect).toHaveBeenCalledWith(101);
  });

  test('MobileActionBar displays labels and triggers callback on click', () => {
    const handleCallNext = vi.fn();

    render(
      <MobileActionBar
        label="Next: GC-001"
        sublabel="3 visitors waiting"
        actionText="Call Next"
        onAction={handleCallNext}
        variant="secondary"
      />
    );

    expect(screen.getByText('Next: GC-001')).toBeInTheDocument();
    expect(screen.getByText('3 visitors waiting')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Call Next' }));
    expect(handleCallNext).toHaveBeenCalledTimes(1);
  });
});

describe('Footer and ViewportIndicator', () => {
  test('Footer renders responsive navigation links and platform details', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    expect(screen.getByText('QueueLess')).toBeInTheDocument();
    expect(
      screen.getByText(/Mobile, Tablet & Desktop Responsive/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Browse Organisations/i })
    ).toHaveAttribute('href', '/organisations');
    expect(screen.getByRole('link', { name: /Sign In/i })).toHaveAttribute(
      'href',
      '/login'
    );
    expect(
      screen.getByRole('link', { name: /Create Account/i })
    ).toHaveAttribute('href', '/register');
  });

  test('ViewportIndicator hides by default and renders current size when visible', () => {
    setWindowSize(375, 812);
    const { rerender } = render(<ViewportIndicator />);
    expect(
      screen.queryByLabelText('Current viewport breakpoint')
    ).not.toBeInTheDocument();

    rerender(<ViewportIndicator visible />);
    expect(screen.getByText('Mobile (375x812)')).toBeInTheDocument();
  });
});
