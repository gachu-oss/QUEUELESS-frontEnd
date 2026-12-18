import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyTickets, updateTicketStatus } from '../services/queueService';
import { ACTIVE_TICKET_STATUSES, formatWaitDuration } from '../utils/queueFormatters';
import Badge from '../components/Badge';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'past', label: 'Past' },
];

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadTickets() {
      try {
        const data = await getMyTickets();
        if (active) setTickets(data);
      } catch (err) {
        if (active) {
          setError(
            err.userMessage || err.response?.data?.detail || 'Failed to load ticket history.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadTickets();
    return () => {
      active = false;
    };
  }, []);

  async function handleCancel(ticketId) {
    setCancellingId(ticketId);
    setError('');
    try {
      const updated = await updateTicketStatus(ticketId, 'CANCELLED');
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId ? { ...t, ...(updated || { status: 'CANCELLED' }) } : t
        )
      );
    } catch (err) {
      setError(err.userMessage || err.response?.data?.detail || 'Could not cancel ticket.');
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) return <Loading message="Loading your tickets..." />;

  const activeCount = tickets.filter((t) =>
    ACTIVE_TICKET_STATUSES.includes(t.status)
  ).length;
  const pastCount = tickets.length - activeCount;

  const filterCounts = {
    all: tickets.length,
    active: activeCount,
    past: pastCount,
  };

  const filteredTickets = tickets.filter((ticket) => {
    const isActive = ACTIVE_TICKET_STATUSES.includes(ticket.status);
    if (filter === 'active') return isActive;
    if (filter === 'past') return !isActive;
    return true;
  });

  return (
    <div className="min-h-[calc(100vh-60px)] bg-white text-brand-charcoal">
      {/* Brand-Green Header Band + Integrated Filter Tabs */}
      <section className="bg-brand-green text-white border-t border-white/10">
        <div className="max-w-5xl mx-auto px-4 pt-9 sm:pt-11">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
                Ticket History
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-1.5">
                My Tickets
              </h1>
              <p className="text-sm text-white/75 mt-1.5">
                View your active queue passes and completed, cancelled, or skipped tickets.
              </p>
            </div>

            <Link
              to="/organisations"
              className="inline-flex items-center justify-center bg-brand-amber text-brand-charcoal font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition whitespace-nowrap shrink-0"
            >
              Join a Queue
            </Link>
          </header>

          <div className="flex flex-wrap items-center gap-1 sm:gap-2 border-t border-white/10">
            {FILTERS.map((item) => {
              const isSelected = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-pressed={isSelected}
                  onClick={() => setFilter(item.id)}
                  className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-sm font-semibold border-b-2 transition cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'border-brand-amber text-white'
                      : 'border-transparent text-white/65 hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-brand-amber/20 text-brand-amber'
                        : 'bg-white/10 text-white/70'
                    }`}
                  >
                    {filterCounts[item.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pure White Workspace Body */}
      <div className="max-w-5xl mx-auto px-4 pt-8 pb-16 space-y-6">
        <ErrorBanner message={error} />

        {!error && tickets.length > 0 && (
          <div className="grid grid-cols-3 gap-px bg-gray-200/90 border border-gray-200/90 rounded-2xl overflow-hidden">
            <div className="bg-white px-5 py-4 flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Total
              </span>
              <span className="text-2xl font-extrabold text-brand-charcoal tabular-nums">
                {tickets.length}
              </span>
            </div>
            <div className="bg-white px-5 py-4 flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Active
              </span>
              <span className="text-2xl font-extrabold text-amber-600 tabular-nums">
                {activeCount}
              </span>
            </div>
            <div className="bg-white px-5 py-4 flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Past
              </span>
              <span className="text-2xl font-extrabold text-brand-green tabular-nums">
                {pastCount}
              </span>
            </div>
          </div>
        )}

        {!error && filteredTickets.length === 0 ? (
          <div className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl py-16 px-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-brand-mint text-brand-green flex items-center justify-center mx-auto mb-4">
              <svg
                aria-hidden="true"
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z"
                />
              </svg>
            </div>
            <h2 className="text-base font-bold text-brand-charcoal">
              No {filter === 'all' ? '' : `${filter} `}tickets found.
            </h2>
            <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
              Join a queue at any participating organisation to receive a live digital ticket.
            </p>
            <div className="mt-6">
              <Link
                to="/organisations"
                className="inline-block bg-brand-green text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:opacity-90 transition"
              >
                Browse Organisations
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-gray-200/90 rounded-2xl overflow-hidden divide-y divide-gray-200/70">
            {filteredTickets.map((ticket) => {
              const isActive = ACTIVE_TICKET_STATUSES.includes(ticket.status);
              const prefix = String(ticket.ticket_number || '').split('-')[0] || 'Q';
              return (
                <div
                  key={ticket.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <span
                      className={`w-11 h-11 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                        ticket.status === 'CALLED'
                          ? 'bg-brand-amber/20 text-amber-800'
                          : isActive
                            ? 'bg-brand-mint text-brand-green'
                            : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {prefix}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-base font-extrabold text-brand-green tabular-nums">
                          {ticket.ticket_number}
                        </span>
                        <Badge status={ticket.status} />
                      </div>
                      <p className="text-sm font-semibold text-brand-charcoal mt-0.5 truncate">
                        {ticket.service_name || `Service #${ticket.service_id}`}
                      </p>
                      {isActive &&
                        (ticket.position ||
                          (ticket.status === 'WAITING' &&
                            ticket.estimated_wait_minutes != null)) && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            {ticket.position ? `Position #${ticket.position}` : ''}
                            {ticket.position &&
                            ticket.status === 'WAITING' &&
                            ticket.estimated_wait_minutes != null
                              ? ' · '
                              : ''}
                            {ticket.status === 'WAITING' &&
                            ticket.estimated_wait_minutes != null
                              ? `Est. wait: ${formatWaitDuration(ticket.estimated_wait_minutes)} (approx.)`
                              : ''}
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <Link
                      to={`/customer/tickets/${ticket.id}`}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-mint text-brand-green hover:opacity-90 transition"
                    >
                      View Details
                    </Link>
                    {ticket.status === 'WAITING' && (
                      <button
                        type="button"
                        disabled={cancellingId === ticket.id}
                        onClick={() => handleCancel(ticket.id)}
                        className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-red-200 text-red-700 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                      >
                        {cancellingId === ticket.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
