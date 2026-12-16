import { describe, test, expect, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import {
  ACTIVE_TICKET_STATUSES,
  TERMINAL_TICKET_STATUSES,
  calculateQueueProgress,
  estimateQueueWaitMinutes,
  formatQueueSummary,
  formatWaitDuration,
  getTicketStatusMeta,
  isActiveTicketStatus,
  isTerminalTicketStatus,
  isValidTicketNumber,
  parseTicketNumber,
} from '../utils/queueFormatters';

function setNavigatorOnline(value) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    writable: true,
    value,
  });
}

function NetworkProbe() {
  const network = useNetworkStatus();
  return (
    <div>
      <span data-testid="net-online">{String(network.isOnline)}</span>
      <span data-testid="net-was-offline">{String(network.wasOffline)}</span>
      <span data-testid="net-changed">{network.lastChangedAt || 'none'}</span>
    </div>
  );
}

afterEach(() => {
  setNavigatorOnline(true);
});

describe('queueFormatters utility module', () => {
  test('formats wait durations across sub-minute, minute, and multi-hour ranges', () => {
    expect(formatWaitDuration(0)).toBe('Under 1 min');
    expect(formatWaitDuration(-5)).toBe('Under 1 min');
    expect(formatWaitDuration(Number.NaN)).toBe('Under 1 min');
    expect(formatWaitDuration(1)).toBe('1 min');
    expect(formatWaitDuration(14)).toBe('14 mins');
    expect(formatWaitDuration(60)).toBe('1 hr');
    expect(formatWaitDuration(120)).toBe('2 hrs');
    expect(formatWaitDuration(75)).toBe('1 hr 15 mins');
    expect(formatWaitDuration(121)).toBe('2 hrs 1 min');
  });

  test('estimates wait minutes and queue progress accurately', () => {
    expect(estimateQueueWaitMinutes(4, 6)).toBe(24);
    expect(estimateQueueWaitMinutes(0, 6)).toBe(0);
    expect(estimateQueueWaitMinutes(-2, 0)).toBe(0);
    expect(estimateQueueWaitMinutes(3, -1)).toBe(15);

    expect(calculateQueueProgress(1, 1)).toBe(100);
    expect(calculateQueueProgress(5, 1)).toBe(100);
    expect(calculateQueueProgress(5, 5)).toBe(0);
    expect(calculateQueueProgress(5, 7)).toBe(0);
    expect(calculateQueueProgress(5, 3)).toBe(50);
  });

  test('returns status metadata and classifies active vs terminal states', () => {
    expect(ACTIVE_TICKET_STATUSES).toEqual(['WAITING', 'CALLED', 'SERVING']);
    expect(TERMINAL_TICKET_STATUSES).toEqual([
      'COMPLETED',
      'CANCELLED',
      'SKIPPED',
    ]);

    expect(getTicketStatusMeta('waiting').shortLabel).toBe('Waiting');
    expect(getTicketStatusMeta('CALLED').shortLabel).toBe('Called');
    expect(getTicketStatusMeta('SERVING').shortLabel).toBe('Serving');
    expect(getTicketStatusMeta('COMPLETED').shortLabel).toBe('Completed');
    expect(getTicketStatusMeta('CANCELLED').shortLabel).toBe('Cancelled');
    expect(getTicketStatusMeta('SKIPPED').shortLabel).toBe('Skipped');
    expect(getTicketStatusMeta('CUSTOM_STATE').shortLabel).toBe('CUSTOM_STATE');
    expect(getTicketStatusMeta(null).shortLabel).toBe('Unknown');

    expect(isActiveTicketStatus('WAITING')).toBe(true);
    expect(isActiveTicketStatus('COMPLETED')).toBe(false);
    expect(isTerminalTicketStatus('CANCELLED')).toBe(true);
    expect(isTerminalTicketStatus('SERVING')).toBe(false);
  });

  test('parses and validates ticket numbers cleanly', () => {
    expect(parseTicketNumber('gc-014')).toEqual({
      prefix: 'GC',
      sequence: 14,
      valid: true,
    });
    expect(isValidTicketNumber('LAB-001')).toBe(true);
    expect(isValidTicketNumber('INVALID')).toBe(false);
    expect(isValidTicketNumber(12345)).toBe(false);
  });

  test('summarizes ticket counts by status', () => {
    expect(formatQueueSummary([])).toEqual({
      total: 0,
      waiting: 0,
      active: 0,
      completed: 0,
      cancelled: 0,
      skipped: 0,
    });

    const summary = formatQueueSummary([
      { status: 'WAITING' },
      { status: 'WAITING' },
      { status: 'CALLED' },
      { status: 'SERVING' },
      { status: 'COMPLETED' },
      { status: 'CANCELLED' },
      { status: 'SKIPPED' },
    ]);

    expect(summary).toEqual({
      total: 7,
      waiting: 2,
      active: 2,
      completed: 1,
      cancelled: 1,
      skipped: 1,
    });
  });
});

describe('useNetworkStatus hook', () => {
  test('reacts to browser offline and online events', () => {
    setNavigatorOnline(true);
    render(<NetworkProbe />);

    expect(screen.getByTestId('net-online')).toHaveTextContent('true');
    expect(screen.getByTestId('net-was-offline')).toHaveTextContent('false');
    expect(screen.getByTestId('net-changed')).toHaveTextContent('none');

    act(() => {
      setNavigatorOnline(false);
      window.dispatchEvent(new Event('offline'));
    });

    expect(screen.getByTestId('net-online')).toHaveTextContent('false');
    expect(screen.getByTestId('net-was-offline')).toHaveTextContent('true');
    expect(screen.getByTestId('net-changed')).not.toHaveTextContent('none');

    act(() => {
      setNavigatorOnline(true);
      window.dispatchEvent(new Event('online'));
    });

    expect(screen.getByTestId('net-online')).toHaveTextContent('true');
    expect(screen.getByTestId('net-was-offline')).toHaveTextContent('true');
  });
});
