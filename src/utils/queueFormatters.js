export const ACTIVE_TICKET_STATUSES = ['WAITING', 'CALLED', 'SERVING'];
export const TERMINAL_TICKET_STATUSES = ['COMPLETED', 'CANCELLED', 'SKIPPED'];

const STATUS_METADATA = {
  WAITING: {
    label: 'Waiting in Queue',
    shortLabel: 'Waiting',
    tone: 'amber',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'You are in line. Keep an eye on your live position.',
  },
  CALLED: {
    label: 'Called to Counter',
    shortLabel: 'Called',
    tone: 'green',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Please proceed to your assigned service counter now.',
  },
  SERVING: {
    label: 'Currently Serving',
    shortLabel: 'Serving',
    tone: 'blue',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
    description: 'Your session is currently underway at the counter.',
  },
  COMPLETED: {
    label: 'Service Completed',
    shortLabel: 'Completed',
    tone: 'neutral',
    badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
    description: 'Thank you for visiting. Your ticket is closed.',
  },
  CANCELLED: {
    label: 'Ticket Cancelled',
    shortLabel: 'Cancelled',
    tone: 'red',
    badgeClass: 'bg-red-100 text-red-700 border-red-200',
    description: 'This ticket was cancelled and removed from the queue.',
  },
  SKIPPED: {
    label: 'Ticket Skipped',
    shortLabel: 'Skipped',
    tone: 'orange',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
    description: 'You were not present when called. Contact staff for assistance.',
  },
};

export function formatWaitDuration(minutes) {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    return 'Under 1 min';
  }

  const rounded = Math.round(minutes);
  if (rounded < 60) {
    return `${rounded} min${rounded === 1 ? '' : 's'}`;
  }

  const hours = Math.floor(rounded / 60);
  const remainingMinutes = rounded % 60;
  if (remainingMinutes === 0) {
    return `${hours} hr${hours === 1 ? '' : 's'}`;
  }

  return `${hours} hr${hours === 1 ? '' : 's'} ${remainingMinutes} min${
    remainingMinutes === 1 ? '' : 's'
  }`;
}

export function estimateQueueWaitMinutes(position, avgServiceMinutes = 5) {
  const safePosition =
    Number.isFinite(position) && position > 0 ? Math.floor(position) : 0;
  const safeAvg =
    Number.isFinite(avgServiceMinutes) && avgServiceMinutes > 0
      ? avgServiceMinutes
      : 5;

  return safePosition * safeAvg;
}

export function calculateQueueProgress(initialPosition, currentPosition) {
  if (!Number.isFinite(initialPosition) || initialPosition <= 1) {
    return currentPosition <= 1 ? 100 : 0;
  }

  if (!Number.isFinite(currentPosition) || currentPosition <= 1) {
    return 100;
  }

  if (currentPosition >= initialPosition) {
    return 0;
  }

  const completedSteps = initialPosition - currentPosition;
  const totalSteps = initialPosition - 1;
  return Math.min(100, Math.max(0, Math.round((completedSteps / totalSteps) * 100)));
}

export function getTicketStatusMeta(status) {
  const normalized = typeof status === 'string' ? status.trim().toUpperCase() : '';
  return (
    STATUS_METADATA[normalized] || {
      label: normalized || 'Unknown Status',
      shortLabel: normalized || 'Unknown',
      tone: 'neutral',
      badgeClass: 'bg-gray-100 text-gray-700 border-gray-200',
      description: 'Ticket status is being synchronized.',
    }
  );
}

export function isActiveTicketStatus(status) {
  const normalized = typeof status === 'string' ? status.trim().toUpperCase() : '';
  return ACTIVE_TICKET_STATUSES.includes(normalized);
}

export function isTerminalTicketStatus(status) {
  const normalized = typeof status === 'string' ? status.trim().toUpperCase() : '';
  return TERMINAL_TICKET_STATUSES.includes(normalized);
}

export function parseTicketNumber(ticketNumber) {
  if (typeof ticketNumber !== 'string') {
    return { prefix: '', sequence: null, valid: false };
  }

  const match = ticketNumber.trim().toUpperCase().match(/^([A-Z]{1,6})-(\d{1,6})$/);
  if (!match) {
    return { prefix: '', sequence: null, valid: false };
  }

  return {
    prefix: match[1],
    sequence: Number.parseInt(match[2], 10),
    valid: true,
  };
}

export function isValidTicketNumber(ticketNumber) {
  return parseTicketNumber(ticketNumber).valid;
}

export function formatQueueSummary(tickets = []) {
  if (!Array.isArray(tickets) || tickets.length === 0) {
    return {
      total: 0,
      waiting: 0,
      active: 0,
      completed: 0,
      cancelled: 0,
      skipped: 0,
    };
  }

  return tickets.reduce(
    (acc, ticket) => {
      const status = (ticket?.status || '').toUpperCase();
      acc.total += 1;
      if (status === 'WAITING') acc.waiting += 1;
      if (status === 'CALLED' || status === 'SERVING') acc.active += 1;
      if (status === 'COMPLETED') acc.completed += 1;
      if (status === 'CANCELLED') acc.cancelled += 1;
      if (status === 'SKIPPED') acc.skipped += 1;
      return acc;
    },
    {
      total: 0,
      waiting: 0,
      active: 0,
      completed: 0,
      cancelled: 0,
      skipped: 0,
    }
  );
}
