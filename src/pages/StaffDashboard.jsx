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
import Badge from '../components/Badge';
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
        // Admins also receive inactive services; only offer active ones in the queue desk
        const activeServices = orgServices.filter((svc) => svc.is_active !== false);
        setServices(activeServices);
        // A turned-off counter can't call customers, so don't offer it
        const activeCounters = orgCounters.filter(isCounterActive);
        setCounters(activeCounters);

        const initialService =
          activeServices.find((s) => String(s.id) === String(routeServiceId)) ||
          activeServices[0];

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
          setError(err.userMessage || err.response?.data?.detail || 'Failed to load staff workspace.');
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
        setError(err.userMessage || err.response?.data?.detail || 'Failed to refresh queue.');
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
          setError(err.userMessage || err.response?.data?.detail || 'Failed to refresh queue.');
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

    try {
      await callNextTicket(
        selectedServiceId,
        selectedCounterId || undefined
      );
      await refreshQueue(selectedServiceId);
    } catch (err) {
      setError(err.userMessage || err.response?.data?.detail || 'Could not call next ticket.');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleStatusChange(ticketId, status) {
    setActionLoading(true);
    setError('');

    try {
      await updateTicketStatus(ticketId, status);
      await refreshQueue(selectedServiceId);
    } catch (err) {
      setError(err.userMessage || err.response?.data?.detail || 'Could not update ticket status.');
    } finally {
      setActionLoading(false);
    }
  }

  if (!orgId) {
    return (
      <div className="min-h-[calc(100vh-60px)] bg-white flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-8 text-center space-y-3">
          <h1 className="text-2xl font-extrabold text-brand-green">
            No Organisation Assigned
          </h1>
          <p className="text-sm text-gray-600">
            Your staff account is not linked to an organisation yet. Ask an organisation
            administrator to add you to a branch.
          </p>
          {user?.role === 'ADMIN' && (
            <div className="pt-2">
              <Link
                to="/admin/dashboard"
                className="inline-block bg-brand-green text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:opacity-90 transition"
              >
                Go to Admin Dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (loading) return <Loading message="Loading staff queue desk..." />;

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
    <div className="min-h-[calc(100vh-60px)] bg-white text-brand-charcoal">
      {/* Brand-Green Header Band + Integrated Controls */}
      <section className="bg-brand-green text-white border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 pt-9 sm:pt-11 pb-6">
          <header className="pb-7">
            <p className="text-xs font-bold uppercase tracking-widest text-brand-amber">
              Staff Queue Desk
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mt-1.5">
              {organisation ? organisation.name : 'Staff Queue Dashboard'}
            </h1>
            <p className="text-sm text-white/75 mt-1.5">
              Signed in as {user?.full_name || user?.name || 'Counter Staff'}
              {organisation?.location ? ` · ${organisation.location}` : ''}
            </p>
          </header>

          {/* Integrated Queue & Counter Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end pt-5 border-t border-white/10">
            <div className="md:col-span-5">
              <label
                htmlFor="serviceSelect"
                className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5"
              >
                Service Queue
              </label>
              <select
                id="serviceSelect"
                value={selectedServiceId}
                onChange={(e) => handleServiceChange(e.target.value)}
                className="w-full bg-white text-brand-charcoal rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-amber"
              >
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.prefix})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="counterSelect"
                className="block text-[11px] font-bold uppercase tracking-wider text-white/70 mb-1.5"
              >
                Assigned Counter
              </label>
              <select
                id="counterSelect"
                value={selectedCounterId}
                onChange={(e) => setSelectedCounterId(e.target.value)}
                className="w-full bg-white text-brand-charcoal rounded-xl px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-amber"
              >
                {counters.map((counter) => (
                  <option key={counter.id} value={counter.id}>
                    {counter.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3 flex flex-col">
              <span className="text-[11px] text-white/60 mb-1.5 md:text-right">
                Auto-refreshes every 10s
              </span>
              <button
                type="button"
                onClick={() => refreshQueue(selectedServiceId)}
                className="w-full bg-white/10 border border-white/25 text-white font-semibold text-sm px-4 py-2.5 rounded-xl hover:bg-white/20 transition cursor-pointer"
              >
                Refresh Queue
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pure White Workspace Body */}
      <div className="max-w-6xl mx-auto px-4 pt-8 pb-16">
        <ErrorBanner message={error} />

        {/* Queue Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-gray-200/90 border border-gray-200/90 rounded-2xl overflow-hidden mb-6">
          <div className="bg-white px-6 py-4 flex items-baseline justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Waiting
              </p>
              <p className="text-xs text-gray-400 mt-0.5">In line right now</p>
            </div>
            <p className="text-3xl font-extrabold text-amber-600 tabular-nums">
              {waitingTickets.length}
            </p>
          </div>
          <div className="bg-white px-6 py-4 flex items-baseline justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Active
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Called or serving</p>
            </div>
            <p className="text-3xl font-extrabold text-brand-charcoal tabular-nums">
              {activeTickets.length}
            </p>
          </div>
          <div className="bg-white px-6 py-4 flex items-baseline justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Processed
              </p>
              <p className="text-xs text-gray-400 mt-0.5">Completed, skipped, or cancelled</p>
            </div>
            <p className="text-3xl font-extrabold text-brand-green tabular-nums">
              {finishedTickets.length}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Current Ticket Desk */}
          <section className="lg:col-span-5 bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-gray-200/80">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Current Ticket · {activeCounter ? activeCounter.name : 'Desk'}
              </span>
              {activeTicket && <Badge status={activeTicket.status} />}
            </div>

            {activeTicket ? (
              <div className="py-10 text-center">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {activeTicket.service_name}
                </p>
                <h2 className="text-5xl sm:text-6xl font-extrabold text-brand-green tracking-wider tabular-nums mt-2">
                  {activeTicket.ticket_number}
                </h2>
                <p className="text-xs text-gray-500 mt-3">
                  {activeTicket.status === 'CALLED'
                    ? 'Waiting for visitor to arrive at counter'
                    : 'Visitor is currently being served'}
                </p>
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-base font-bold text-brand-charcoal">
                  No Active Ticket
                </p>
                <p className="text-xs text-gray-500 mt-1.5">
                  {waitingTickets.length > 0
                    ? `${waitingTickets.length} visitor(s) waiting in line.`
                    : 'No visitors waiting in this queue.'}
                </p>
              </div>
            )}

            <div className="pt-5 border-t border-gray-200/80 space-y-2.5">
              {!activeTicket && (
                <button
                  type="button"
                  disabled={actionLoading || waitingTickets.length === 0}
                  onClick={handleCallNext}
                  className="w-full bg-brand-green text-white font-semibold text-sm py-3 rounded-xl hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  {actionLoading ? 'Calling...' : 'Call Next Ticket'}
                </button>
              )}

              {activeTicket?.status === 'CALLED' && (
                <>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(activeTicket.id, 'SERVING')}
                    className="w-full bg-brand-green text-white font-semibold text-sm py-3 rounded-xl hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                  >
                    Start Serving
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleStatusChange(activeTicket.id, 'SKIPPED')}
                    className="w-full bg-white border border-red-200 text-red-700 font-semibold text-sm py-2.5 rounded-xl hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                  >
                    Skip Ticket
                  </button>
                </>
              )}

              {activeTicket?.status === 'SERVING' && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleStatusChange(activeTicket.id, 'COMPLETED')}
                  className="w-full bg-brand-green text-white font-semibold text-sm py-3 rounded-xl hover:opacity-90 transition cursor-pointer disabled:opacity-50"
                >
                  Complete Service
                </button>
              )}
            </div>
          </section>

          {/* Waiting Queue & Processed History */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white border border-gray-200/90 rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200/80 flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-brand-green">
                  Waiting Queue ({waitingTickets.length})
                </h2>
                <span className="text-xs text-gray-500">Next in line at top</span>
              </div>

              {waitingTickets.length === 0 ? (
                <div className="text-center py-12 px-6">
                  <p className="text-sm text-gray-500">
                    No waiting tickets for this service.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200/70">
                  {waitingTickets.map((ticket, index) => (
                    <div
                      key={ticket.id}
                      className="px-6 py-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl font-extrabold text-xs flex items-center justify-center shrink-0 ${
                            index === 0
                              ? 'bg-brand-amber/20 text-amber-800'
                              : 'bg-brand-mint text-brand-green'
                          }`}
                        >
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-brand-charcoal text-sm tabular-nums">
                            {ticket.ticket_number}
                          </p>
                          <p className="text-xs text-gray-500">
                            Est. wait: ~{ticket.estimated_wait_minutes ?? 10} mins
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <Badge status={ticket.status} />
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => handleStatusChange(ticket.id, 'SKIPPED')}
                          className="inline-flex items-center min-h-10 text-xs font-semibold text-gray-500 hover:text-red-600 px-3 cursor-pointer disabled:opacity-40"
                        >
                          Skip
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {finishedTickets.length > 0 && (
              <section className="bg-[#F8FBFA] border border-gray-200/80 rounded-2xl p-6">
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500 pb-3 border-b border-gray-200/80">
                  Recently Processed ({finishedTickets.length})
                </h2>
                <div className="divide-y divide-gray-200/70">
                  {finishedTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="py-3 flex items-center justify-between text-sm"
                    >
                      <span className="font-semibold text-brand-charcoal tabular-nums">
                        {ticket.ticket_number}
                      </span>
                      <Badge status={ticket.status} />
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
