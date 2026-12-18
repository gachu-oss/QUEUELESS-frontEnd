import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyTickets } from '../services/queueService';
import { ACTIVE_TICKET_STATUSES, formatWaitDuration } from '../utils/queueFormatters';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadTickets() {
      try {
        const data = await getMyTickets();
        if (active) setTickets(data);
      } catch (err) {
        if (active) {
          setError(err.userMessage || err.response?.data?.detail || 'Failed to load your tickets.');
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

  if (loading) return <Loading />;

  const activeTickets = tickets.filter((t) =>
    ACTIVE_TICKET_STATUSES.includes(t.status)
  );
  const recentPast = tickets
    .filter((t) => !ACTIVE_TICKET_STATUSES.includes(t.status))
    .slice(0, 3);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-brand-green text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
            Customer Dashboard
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Welcome, {user?.full_name || user?.name || 'Guest'}
          </h1>
          <p className="text-sm text-white/80 mt-1">
            Track your active tickets or join a new service queue.
          </p>
        </div>

        <Link
          to="/organisations"
          className="inline-block bg-brand-amber text-brand-charcoal font-bold text-sm px-5 py-2.5 rounded-xl hover:opacity-90 transition text-center"
        >
          Browse Organisations
        </Link>
      </div>

      <ErrorBanner message={error} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-brand-green">
              Active Tickets ({activeTickets.length})
            </h2>
            <Link
              to="/customer/my-tickets"
              className="inline-flex items-center min-h-10 text-xs font-semibold text-brand-green hover:underline"
            >
              View All →
            </Link>
          </div>

          {activeTickets.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-xl space-y-2">
              <p className="text-sm text-gray-600">You have no active tickets right now.</p>
              <Link
                to="/organisations"
                className="inline-block text-xs font-semibold text-brand-green underline"
              >
                Find an organisation to join a queue
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {activeTickets.map((ticket) => {
                const showWait =
                  ticket.status === 'WAITING' && ticket.estimated_wait_minutes != null;
                return (
                  <div
                    key={ticket.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-extrabold text-brand-green text-base">
                        {ticket.ticket_number}
                      </p>
                      <p className="text-xs text-gray-600">
                        {ticket.service_name || `Service #${ticket.service_id}`}
                      </p>
                      {(ticket.position || showWait) && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          {ticket.position ? `Position #${ticket.position}` : ''}
                          {ticket.position && showWait ? ' · ' : ''}
                          {showWait
                            ? `Est. wait: ${formatWaitDuration(ticket.estimated_wait_minutes)} (approx.)`
                            : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge status={ticket.status} />
                      <Link
                        to={`/customer/tickets/${ticket.id}`}
                        className="inline-flex items-center min-h-10 text-xs font-semibold text-brand-green hover:underline"
                      >
                        View Ticket →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-brand-green">Recent History</h2>
            <Link
              to="/customer/my-tickets"
              className="inline-flex items-center min-h-10 text-xs font-semibold text-brand-green hover:underline"
            >
              Full History →
            </Link>
          </div>

          {recentPast.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-xl">
              <p className="text-sm text-gray-500">No past tickets yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentPast.map((ticket) => (
                <div
                  key={ticket.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-bold text-brand-charcoal text-sm">
                      {ticket.ticket_number}
                    </p>
                    <p className="text-xs text-gray-500">
                      {ticket.service_name || `Service #${ticket.service_id}`}
                    </p>
                  </div>
                  <Badge status={ticket.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
