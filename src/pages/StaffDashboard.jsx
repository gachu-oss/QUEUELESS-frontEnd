import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getOrganisations,
  getServices,
  getCounters,
  isCounterActive,
  getServiceQueue,
  callNextTicket,
  updateTicketStatus,
} from '../services/queueService';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Loading from '../components/Loading';
import ErrorBanner from '../components/ErrorBanner';

const POLL_INTERVAL_MS = 10000;

export default function StaffDashboard() {
  const { user } = useAuth();
  const { serviceId: routeServiceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const orgId = user?.organisation_id ?? null;

  const [organisation, setOrganisation] = useState(null);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState(routeServiceId || '');
  const [selectedCounterId, setSelectedCounterId] = useState('');
  const [queue, setQueue] = useState([]);

  const [loading, setLoading] = useState(Boolean(orgId));
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!orgId) return undefined;

    let active = true;
    async function loadInitialData() {
      // On /staff/queues/:serviceId the service is known, so load its queue at the same time
      const routeQueue = routeServiceId
        ? getServiceQueue(routeServiceId).catch(() => null)
        : null;
      try {
        const [allOrgs, orgServices, orgCounters] = await Promise.all([
          getOrganisations(),
          getServices(orgId),
          getCounters(orgId),
        ]);

        if (!active) return;
        const matchedOrg = allOrgs.find((item) => String(item.id) === String(orgId));
        setOrganisation(matchedOrg || null);
        setServices(orgServices);
        // A turned-off counter can't call customers, so don't offer it
        const activeCounters = orgCounters.filter(isCounterActive);
        setCounters(activeCounters);

        const initialService =
          orgServices.find((s) => String(s.id) === String(routeServiceId)) ||
          orgServices[0];

        if (initialService) {
          const firstServiceId = String(initialService.id);
          setSelectedServiceId(firstServiceId);
          const matchingCounter =
            activeCounters.find((c) => String(c.service_id) === firstServiceId) ||
            activeCounters[0];
          if (matchingCounter) {
            setSelectedCounterId(String(matchingCounter.id));
          }
          const earlyTickets =
            routeQueue && String(routeServiceId) === firstServiceId ? await routeQueue : null;
          const initialTickets = earlyTickets ?? (await getServiceQueue(firstServiceId));
          if (active) setQueue(initialTickets);
        } else if (activeCounters.length > 0) {
          setSelectedCounterId(String(activeCounters[0].id));
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.detail || 'Failed to load staff workspace.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInitialData();
    return () => {
      active = false;
    };
  }, [orgId, routeServiceId]);

  const refreshQueue = useCallback(
    async (serviceId = selectedServiceId) => {
      if (!serviceId) return;
      try {
        const tickets = await getServiceQueue(serviceId);
        setQueue(tickets);
        setError('');
      } catch (err) {
        setError(err.response?.data?.detail || 'Failed to refresh queue.');
      }
    },
    [selectedServiceId]
  );

  // Poll every 10 seconds while tab is visible so newly joined tickets appear automatically
  useEffect(() => {
    if (!selectedServiceId || loading) return undefined;

    let active = true;
    const poll = async () => {
      try {
        const tickets = await getServiceQueue(selectedServiceId);
        if (active) {
          setQueue(tickets);
          setError('');
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.detail || 'Failed to refresh queue.');
        }
      }
    };

    const intervalId = setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        poll();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        poll();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      active = false;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [selectedServiceId, loading]);

  async function handleServiceChange(nextServiceId) {
    setNotice('');
    setSelectedServiceId(nextServiceId);

    const matchingCounter = counters.find(
      (c) => String(c.service_id) === String(nextServiceId)
    );
    if (matchingCounter) {
      setSelectedCounterId(String(matchingCounter.id));
    }

    if (location.pathname.startsWith('/staff/')) {
      navigate(`/staff/queues/${nextServiceId}`, { replace: true });
    }

    await refreshQueue(nextServiceId);
  }

  async function handleCallNext() {
    if (!selectedServiceId) return;
    setActionLoading(true);
    setError('');
    setNotice('');

    try {
      const next = await callNextTicket(
        selectedServiceId,
        selectedCounterId || undefined
      );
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

  if (!orgId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center">
        <Card className="p-8 space-y-3">
          <h1 className="text-2xl font-extrabold text-brand-green">
            No Organisation Assigned
          </h1>
          <p className="text-sm text-gray-600">
            Your staff account is not linked to an organisation yet. Ask an organisation
            administrator to add you to a branch.
          </p>
          {user?.role === 'ADMIN' && (
            <Link
              to="/admin/dashboard"
              className="inline-block bg-brand-green text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition"
            >
              Go to Admin Dashboard
            </Link>
          )}
        </Card>
      </div>
    );
  }

  if (loading) return <Loading />;

  const activeTickets = queue.filter(
    (t) => t.status === 'CALLED' || t.status === 'SERVING'
  );
  // Prefer the ticket assigned to the selected counter (or unassigned) for multi-counter desks
  const activeTicket =
    activeTickets.find(
      (t) =>
        selectedCounterId && String(t.counter_id) === String(selectedCounterId)
    ) ||
    activeTickets.find((t) => t.counter_id == null) ||
    null;

  const waitingTickets = queue.filter((t) => t.status === 'WAITING');
  const finishedTickets = queue.filter(
    (t) =>
      t.status === 'COMPLETED' ||
      t.status === 'SKIPPED' ||
      t.status === 'CANCELLED'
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
            Signed in as {user?.full_name || user?.name || 'Counter Staff'}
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
              {activeTickets.length}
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
              onChange={(e) => handleServiceChange(e.target.value)}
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

          <div className="flex flex-col gap-1">
            <Button
              variant="secondary"
              className="w-full"
              onClick={() => refreshQueue(selectedServiceId)}
            >
              Refresh Queue
            </Button>
            <p className="text-[11px] text-gray-400 text-center">
              Auto-refreshes every 10s
            </p>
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
                <Button
                  variant="primary"
                  className="w-full"
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(activeTicket.id, 'COMPLETED')}
                >
                  Complete Service
                </Button>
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
                        className="inline-flex items-center min-h-10 text-xs font-semibold text-gray-500 hover:text-red-600 px-3 cursor-pointer"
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
