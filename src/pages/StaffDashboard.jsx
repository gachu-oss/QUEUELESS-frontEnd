import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  getOrganisations,
  getServices,
  getCounters,
  getServiceQueue,
  callNextTicket,
  updateTicketStatus,
} from '../services/queueService';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

export default function StaffDashboard() {
  const { user } = useAuth();
  const orgId = user?.organisation_id || 1;

  const [organisation, setOrganisation] = useState(null);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedCounterId, setSelectedCounterId] = useState('');
  const [queue, setQueue] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [allOrgs, orgServices, orgCounters] = await Promise.all([
          getOrganisations(),
          getServices(orgId),
          getCounters(orgId),
        ]);

        const matchedOrg = allOrgs.find((item) => item.id === Number(orgId));
        setOrganisation(matchedOrg || null);
        setServices(orgServices);
        setCounters(orgCounters);

        if (orgCounters.length > 0) {
          setSelectedCounterId(String(orgCounters[0].id));
        }

        if (orgServices.length > 0) {
          const firstServiceId = String(orgServices[0].id);
          setSelectedServiceId(firstServiceId);
          const initialTickets = await getServiceQueue(firstServiceId);
          setQueue(initialTickets);
        }
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to load staff workspace.');
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, [orgId]);

  async function refreshQueue(serviceId = selectedServiceId) {
    if (!serviceId) return;
    try {
      const tickets = await getServiceQueue(serviceId);
      setQueue(tickets);
      setError('');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to refresh queue.');
    }
  }

  useEffect(() => {
    if (!selectedServiceId) return;
    refreshQueue(selectedServiceId);

    const matchingCounter = counters.find(
      (c) => String(c.service_id) === String(selectedServiceId)
    );
    if (matchingCounter) {
      setSelectedCounterId(String(matchingCounter.id));
    }
  }, [selectedServiceId, counters]);

  async function handleCallNext() {
    if (!selectedServiceId) return;
    setActionLoading(true);
    setError('');
    setNotice('');

    try {
      const next = await callNextTicket(selectedServiceId);
      if (!next) {
        setNotice('No waiting tickets in this queue right now.');
      } else {
        setNotice(`Called ticket ${next.ticket_number}.`);
      }
      await refreshQueue(selectedServiceId);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not call next ticket.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleStatusChange(ticketId, status) {
    setActionLoading(true);
    setError('');
    setNotice('');

    try {
      const updated = await updateTicketStatus(ticketId, status);
      if (updated) {
        setNotice(`Ticket ${updated.ticket_number} marked as ${status}.`);
      }
      await refreshQueue(selectedServiceId);
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update ticket status.');
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) return <Loading />;

  const activeTicket = queue.find(
    (t) => t.status === 'CALLED' || t.status === 'SERVING'
  );
  const waitingTickets = queue.filter((t) => t.status === 'WAITING');
  const finishedTickets = queue.filter(
    (t) => t.status === 'COMPLETED' || t.status === 'SKIPPED'
  );
  const activeCounter = counters.find(
    (c) => String(c.id) === String(selectedCounterId)
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="bg-brand-green text-white rounded-2xl p-6 sm:p-8 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-amber">
            Staff Queue Desk
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {organisation ? organisation.name : 'Staff Queue Dashboard'}
          </h1>
          <p className="text-sm text-white/80 mt-1">
            Signed in as {user?.full_name || 'Counter Staff'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="bg-white/10 rounded-xl px-4 py-3">
            <p className="text-xs text-white/75">Waiting</p>
            <p className="text-2xl font-extrabold text-brand-amber mt-0.5">
              {waitingTickets.length}
            </p>
          </div>
          <div className="bg-white/10 rounded-xl px-4 py-3">
            <p className="text-xs text-white/75">Active</p>
            <p className="text-2xl font-extrabold text-white mt-0.5">
              {activeTicket ? 1 : 0}
            </p>
          </div>
          <div className="bg-white/10 rounded-xl px-4 py-3">
            <p className="text-xs text-white/75">Processed</p>
            <p className="text-2xl font-extrabold text-brand-mint mt-0.5">
              {finishedTickets.length}
            </p>
          </div>
        </div>
      </div>

      <Card className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label
              htmlFor="serviceSelect"
              className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5"
            >
              Service Queue
            </label>
            <select
              id="serviceSelect"
              value={selectedServiceId}
              onChange={(e) => {
                setNotice('');
                setSelectedServiceId(e.target.value);
              }}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-green"
            >
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name} ({service.prefix})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="counterSelect"
              className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5"
            >
              Assigned Counter
            </label>
            <select
              id="counterSelect"
              value={selectedCounterId}
              onChange={(e) => setSelectedCounterId(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:border-brand-green"
            >
              {counters.map((counter) => (
                <option key={counter.id} value={counter.id}>
                  {counter.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => refreshQueue(selectedServiceId)}
            >
              Refresh Queue
            </Button>
          </div>
        </div>
      </Card>

      <ErrorBanner message={error} />

      {notice && (
        <div className="mb-6 bg-brand-mint border border-brand-green/20 text-brand-green rounded-xl px-4 py-3 text-sm font-medium">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <Card className="h-full flex flex-col justify-between border-2 border-brand-green/15">
            <div>
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Current Ticket ({activeCounter ? activeCounter.name : 'Desk'})
                </span>
                {activeTicket && <Badge status={activeTicket.status} />}
              </div>

              {activeTicket ? (
                <div className="py-8 text-center">
                  <p className="text-xs text-gray-500 uppercase tracking-wider">
                    {activeTicket.service_name}
                  </p>
                  <h2 className="text-5xl font-extrabold text-brand-green tracking-wider mt-2">
                    {activeTicket.ticket_number}
                  </h2>
                  <p className="text-xs text-gray-500 mt-3">
                    {activeTicket.status === 'CALLED'
                      ? 'Waiting for visitor to arrive at counter'
                      : 'Visitor is currently being served'}
                  </p>
                </div>
              ) : (
                <div className="py-10 text-center">
                  <p className="text-base font-bold text-brand-charcoal">
                    No Active Ticket
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {waitingTickets.length > 0
                      ? `${waitingTickets.length} visitor(s) waiting in line.`
                      : 'No visitors waiting in this queue.'}
                  </p>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-gray-100 space-y-2.5">
              {!activeTicket && (
                <Button
                  variant="primary"
                  className="w-full"
                  disabled={actionLoading || waitingTickets.length === 0}
                  onClick={handleCallNext}
                >
                  {actionLoading ? 'Calling...' : 'Call Next Ticket'}
                </Button>
              )}

              {activeTicket?.status === 'CALLED' && (
                <>
                  <Button
                    variant="primary"
                    className="w-full"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(activeTicket.id, 'SERVING')}
                  >
                    Start Serving
                  </Button>
                  <Button
                    variant="danger"
                    className="w-full"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(activeTicket.id, 'SKIPPED')}
                  >
                    Skip Ticket
                  </Button>
                </>
              )}

              {activeTicket?.status === 'SERVING' && (
                <>
                  <Button
                    variant="primary"
                    className="w-full"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(activeTicket.id, 'COMPLETED')}
                  >
                    Complete Service
                  </Button>
                  <Button
                    variant="danger"
                    className="w-full"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(activeTicket.id, 'SKIPPED')}
                  >
                    Skip Ticket
                  </Button>
                </>
              )}
            </div>
          </Card>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-brand-green">
                Waiting Queue ({waitingTickets.length})
              </h2>
              <span className="text-xs text-gray-500">Next in line at top</span>
            </div>

            {waitingTickets.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-xl">
                <p className="text-sm text-gray-500">No waiting tickets for this service.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {waitingTickets.map((ticket, index) => (
                  <div
                    key={ticket.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-brand-mint text-brand-green font-extrabold text-xs flex items-center justify-center">
                        #{index + 1}
                      </span>
                      <div>
                        <p className="font-bold text-brand-charcoal text-sm">
                          {ticket.ticket_number}
                        </p>
                        <p className="text-xs text-gray-500">
                          Est. wait: ~{ticket.estimated_wait_minutes ?? 10} mins
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge status={ticket.status} />
                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleStatusChange(ticket.id, 'SKIPPED')}
                        className="text-xs font-semibold text-gray-500 hover:text-red-600 px-2 py-1 cursor-pointer"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {finishedTickets.length > 0 && (
            <Card>
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">
                Recently Processed ({finishedTickets.length})
              </h2>
              <div className="divide-y divide-gray-100">
                {finishedTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <span className="font-semibold text-brand-charcoal">
                      {ticket.ticket_number}
                    </span>
                    <Badge status={ticket.status} />
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
