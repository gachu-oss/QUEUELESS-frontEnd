import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTicket, updateTicketStatus } from '../services/queueService';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

const FINISHED = ['COMPLETED', 'CANCELLED', 'SKIPPED'];
const POLL_INTERVAL_MS = 5000;

export default function TicketStatus() {
  const { id, ticketId } = useParams();
  const resolvedTicketId = id || ticketId;

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const fetchTicket = useCallback(async () => {
    try {
      const data = await getTicket(resolvedTicketId);
      setTicket(data);
      setError('');
    } catch (err) {
      setError(err.userMessage || err.response?.data?.detail || 'Failed to load ticket details.');
    } finally {
      setLoading(false);
    }
  }, [resolvedTicketId]);

  const isFinished = FINISHED.includes(ticket?.status);

  // Poll every 5 seconds while visible; pause when tab is hidden or ticket is finished
  useEffect(() => {
    if (isFinished) return undefined;

    let active = true;
    const load = async () => {
      try {
        const data = await getTicket(resolvedTicketId);
        if (!active) return;
        setTicket(data);
        setError('');
      } catch (err) {
        if (!active) return;
        setError(err.userMessage || err.response?.data?.detail || 'Failed to load ticket details.');
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    const intervalId = setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        load();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        load();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [resolvedTicketId, isFinished]);

  async function handleCancel() {
    setUpdating(true);
    setError('');
    try {
      const updated = await updateTicketStatus(ticket.id, 'CANCELLED');
      if (updated) setTicket(updated);
    } catch (err) {
      setError(err.userMessage || err.response?.data?.detail || 'Could not cancel ticket.');
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <Loading />;

  if (!ticket) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center space-y-4">
        <ErrorBanner message={error || 'Ticket not found.'} />
        <Link to="/organisations" className="text-sm font-semibold text-brand-green underline">
          Return to Organisations
        </Link>
      </div>
    );
  }

  const canCancel = ticket.status === 'WAITING';
  const progressWidth =
    ticket.status === 'COMPLETED'
      ? 'w-full'
      : ticket.status === 'SERVING'
        ? 'w-4/5'
        : ticket.status === 'CALLED'
          ? 'w-2/3'
          : ticket.status === 'WAITING'
            ? 'w-1/3'
            : 'w-0';

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between gap-3 mb-4">
        <Link
          to="/organisations"
          className="inline-flex items-center min-h-10 text-xs font-semibold text-brand-green hover:underline"
        >
          ← Browse Organisations
        </Link>
        <Link
          to="/customer/my-tickets"
          className="inline-flex items-center min-h-10 text-xs font-semibold text-brand-green hover:underline"
        >
          My Tickets
        </Link>
      </div>

      <ErrorBanner message={error} />

      {ticket.status === 'CALLED' && (
        <div className="mb-4 bg-brand-amber/30 border border-brand-amber text-brand-charcoal rounded-xl p-4 text-center font-semibold text-sm">
          It is your turn! Please proceed to{' '}
          {ticket.counter_name || (ticket.counter_id ? 'your assigned counter' : 'the service counter')}.
        </div>
      )}

      <Card className="p-6 sm:p-8 shadow-md">
        <div className="flex items-center justify-between border-b border-dashed border-gray-200 pb-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo-mark.png"
              alt="QueueLess"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div>
              <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold">
                Live Digital Ticket
              </p>
              <p className="text-sm font-bold text-brand-green mt-0.5">
                {ticket.service_name || `Service #${ticket.service_id}`}
              </p>
            </div>
          </div>
          <Badge status={ticket.status} />
        </div>

        <div className="py-8 text-center">
          <p className="text-xs uppercase tracking-wider text-gray-500">Ticket Number</p>
          <h1 className="text-5xl font-extrabold text-brand-green tracking-wider mt-1">
            {ticket.ticket_number}
          </h1>
        </div>

        {/* Visual Progress Bar */}
        {ticket.status !== 'CANCELLED' && ticket.status !== 'SKIPPED' && (
          <div className="mb-6">
            <div className="flex justify-between text-xs font-semibold text-gray-400 mb-1.5">
              <span className={ticket.status === 'WAITING' ? 'text-brand-green' : ''}>Waiting</span>
              <span className={ticket.status === 'CALLED' ? 'text-brand-green' : ''}>Called</span>
              <span className={ticket.status === 'SERVING' ? 'text-brand-green' : ''}>Serving</span>
              <span className={ticket.status === 'COMPLETED' ? 'text-brand-green' : ''}>Done</span>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
              <div className={`h-full bg-brand-green rounded-full transition-all ${progressWidth}`} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 bg-brand-mint/50 rounded-xl p-4 text-center">
          <div>
            <p className="text-xs text-gray-500">Queue Position</p>
            <p className="text-xl font-extrabold text-brand-green mt-0.5">
              {ticket.position ? `#${ticket.position}` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Estimated Wait</p>
            <p className="text-xl font-extrabold text-brand-green mt-0.5">
              {ticket.estimated_wait_minutes != null ? `${ticket.estimated_wait_minutes} mins` : '—'}
            </p>
          </div>
        </div>

        <p className="text-xs text-gray-500 text-center mt-3">
          Estimated wait time is approximate and may change.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Button variant="secondary" className="flex-1" onClick={fetchTicket}>
            Refresh Status
          </Button>
          {canCancel && (
            <Button
              variant="danger"
              className="flex-1"
              disabled={updating}
              onClick={handleCancel}
            >
              {updating ? 'Cancelling...' : 'Cancel Ticket'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
