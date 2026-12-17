import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMyTickets, updateTicketStatus } from '../services/queueService';
import { ACTIVE_TICKET_STATUSES, formatWaitDuration } from '../utils/queueFormatters';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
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
          setError(err.response?.data?.detail || 'Failed to load ticket history.');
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
      setError(err.response?.data?.detail || 'Could not cancel ticket.');
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) return <Loading />;

  const filteredTickets = tickets.filter((ticket) => {
    const isActive = ACTIVE_TICKET_STATUSES.includes(ticket.status);
    if (filter === 'active') return isActive;
    if (filter === 'past') return !isActive;
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
            Ticket History
          </p>
          <h1 className="text-3xl font-extrabold text-brand-green mt-1">My Tickets</h1>
          <p className="text-sm text-gray-600 mt-1">
            View your active queue passes and completed, cancelled, or skipped tickets.
          </p>
        </div>

        <Link
          to="/organisations"
          className="inline-block bg-brand-green text-white text-sm font-semibold px-4 py-2.5 rounded-xl hover:opacity-90 transition text-center"
        >
          Join a Queue
        </Link>
      </div>

      <div className="flex gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer ${
              filter === item.id
                ? 'bg-brand-green text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-brand-mint hover:text-brand-green'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ErrorBanner message={error} />

      {!error && filteredTickets.length === 0 ? (
        <Card className="text-center py-10 space-y-2">
          <p className="text-sm text-gray-600">
            No {filter === 'all' ? '' : `${filter} `}tickets found.
          </p>
          <Link
            to="/organisations"
            className="inline-block text-xs font-semibold text-brand-green underline"
          >
            Browse Organisations
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((ticket) => {
            const isActive = ACTIVE_TICKET_STATUSES.includes(ticket.status);
            return (
              <Card
                key={ticket.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg font-extrabold text-brand-green">
                      {ticket.ticket_number}
                    </span>
                    <Badge status={ticket.status} />
                  </div>
                  <p className="text-sm font-semibold text-brand-charcoal mt-1">
                    {ticket.service_name || `Service #${ticket.service_id}`}
                  </p>
                  {isActive && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {ticket.position ? `Position #${ticket.position} · ` : ''}
                      Est. wait: {formatWaitDuration(ticket.estimated_wait_minutes)} (approx.)
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/customer/tickets/${ticket.id}`}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-brand-mint text-brand-green hover:opacity-90 transition"
                  >
                    View Details
                  </Link>
                  {ticket.status === 'WAITING' && (
                    <Button
                      variant="danger"
                      className="text-xs py-2 px-3"
                      disabled={cancellingId === ticket.id}
                      onClick={() => handleCancel(ticket.id)}
                    >
                      {cancellingId === ticket.id ? 'Cancelling...' : 'Cancel'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
